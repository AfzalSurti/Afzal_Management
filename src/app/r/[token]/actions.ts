"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { Priority, WorkType } from "@/generated/prisma/enums";
import { isoToDay, todayISO } from "@/lib/dates";
import {
  day,
  optionalEmail,
  optionalText,
  parseForm,
  requiredText,
  type FormState,
} from "@/lib/form";
import { FINISHED_STATUSES } from "@/lib/labels";
import { emailRequester, notifyManagers, notifyUsers } from "@/lib/notify";
import { prisma } from "@/lib/prisma";
import { checkFiles, filesFrom, removeFiles, saveFiles } from "@/lib/uploads";

const INACTIVE: FormState = {
  error: "This link is no longer active. Please ask for a new one.",
};

const requestSchema = z.object({
  contactEmail: optionalEmail,
  contactPhone: optionalText(30),
  title: requiredText(150),
  workType: z.enum(WorkType, "Please choose one."),
  description: requiredText(5000),
  objective: requiredText(3000),
  // One feature per line becomes a list.
  features: requiredText(5000).transform((text) =>
    text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean),
  ),
  expectedUsers: optionalText(300),
  dataSource: optionalText(300),
  requestedDeadline: day,
  requestedPriority: z.enum(Priority, "Please choose one."),
  urgencyReason: optionalText(1000),
});

// The requester has no login. The secret token in the address is their key,
// so every function here starts by checking it.
async function openLink(token: string) {
  return prisma.requestLink.findFirst({
    where: { token, disabledAt: null },
    include: {
      request: { include: { _count: { select: { attachments: true } } } },
    },
  });
}

export async function submitRequest(
  token: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const link = await openLink(token);
  if (!link) return INACTIVE;
  const existing = link.request;
  if (!existing && link.expiresAt && link.expiresAt < isoToDay(todayISO())) {
    return INACTIVE;
  }
  if (existing && !["SUBMITTED", "INFO_NEEDED"].includes(existing.status)) {
    return {
      error: "This request was already reviewed, so it can't be changed.",
    };
  }

  const { data, problem } = parseForm(requestSchema, formData);
  if (problem) return problem;
  if (data.requestedDeadline < todayISO()) {
    return {
      error: "Please correct the marked fields.",
      fields: { requestedDeadline: "Choose today or a later day." },
    };
  }

  const files = filesFrom(formData);
  const fileProblem = checkFiles(files);
  if (fileProblem)
    return { error: fileProblem, fields: { files: fileProblem } };
  if ((existing?._count.attachments ?? 0) + files.length > 20) {
    return { error: "A request can have at most 20 files." };
  }

  const values = {
    ...data,
    requestedDeadline: isoToDay(data.requestedDeadline),
  };
  const saved = await saveFiles(files);
  let requestId: string;
  try {
    if (existing) {
      // The status check is repeated here in case the manager was faster.
      await prisma.workRequest.update({
        where: {
          id: existing.id,
          status: { in: ["SUBMITTED", "INFO_NEEDED"] },
        },
        data: {
          ...values,
          status: "SUBMITTED",
          attachments: { create: saved },
          activities: {
            create: {
              summary: "updated the request",
              visibleToRequester: true,
            },
          },
        },
      });
      requestId = existing.id;
    } else {
      const created = await prisma.workRequest.create({
        data: {
          ...values,
          linkId: link.id,
          attachments: { create: saved },
          activities: {
            create: { summary: "sent the request", visibleToRequester: true },
          },
        },
      });
      requestId = created.id;
    }
  } catch (error) {
    await removeFiles(saved); // don't leave files that belong to nothing
    console.error("Saving a request failed:", error);
    return { error: "We could not save this. Reload the page and try again." };
  }

  const text = existing
    ? `Request updated: ${data.title}`
    : `New request: ${data.title}`;
  await notifyManagers(requestId, text);
  await notifyUsers([link.createdById], requestId, text);
  if (!existing) {
    await emailRequester(
      requestId,
      "We received your request. The manager will review it.",
    );
  }
  refresh();
  return { ok: "Your request was sent." };
}

const replySchema = z.object({ body: requiredText(3000) });

export async function sendReply(
  token: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const request = (await openLink(token))?.request;
  if (!request) return INACTIVE;
  if (FINISHED_STATUSES.includes(request.status)) {
    return { error: "This request is finished, so messages are closed." };
  }
  const { data, problem } = parseForm(replySchema, formData);
  if (problem) return problem;

  await prisma.workRequest.update({
    where: { id: request.id },
    data: {
      awaitingReply: false,
      messages: { create: { kind: "REPLY", body: data.body } },
    },
  });
  const text = `New reply: ${request.title}`;
  // Before approval nobody is assigned, so the managers hear about it.
  if (request.assignedToId)
    await notifyUsers([request.assignedToId], request.id, text);
  else await notifyManagers(request.id, text);
  refresh();
  return { ok: "Your message was sent." };
}
