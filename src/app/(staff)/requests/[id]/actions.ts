"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { Priority } from "@/generated/prisma/enums";
import { isoToDay } from "@/lib/dates";
import {
  day,
  optionalText,
  parseForm,
  requiredText,
  type FormState,
} from "@/lib/form";
import { FINISHED_STATUSES } from "@/lib/labels";
import { emailRequester, notifyManagers, notifyUsers } from "@/lib/notify";
import { prisma } from "@/lib/prisma";
import { changePlan, getRequestFor, moveRequest } from "@/lib/requests";
import { requireRole, requireUser } from "@/lib/session";

const CHANGED: FormState = {
  error:
    "Someone changed this request a moment ago. Reload the page to see it.",
};

// ---------- Manager ----------

const planSchema = z.object({
  finalPriority: z.enum(Priority, "Please choose one."),
  finalDeadline: day,
  assignedToId: requiredText(50),
  managerNote: optionalText(2000),
});

async function readPlan(formData: FormData) {
  const { data, problem } = parseForm(planSchema, formData);
  if (problem) return { problem };
  const developer = await prisma.user.findFirst({
    where: { id: data.assignedToId, role: "DEVELOPER", active: true },
  });
  if (!developer) {
    return {
      problem: { error: "Choose an active developer." } satisfies FormState,
    };
  }
  return { plan: { ...data, finalDeadline: isoToDay(data.finalDeadline) } };
}

export async function approveRequest(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const manager = await requireRole("MANAGER");
  const request = await getRequestFor(manager, id);
  const { plan, problem } = await readPlan(formData);
  if (problem) return problem;

  const done = await moveRequest({
    id,
    from: ["SUBMITTED", "INFO_NEEDED"],
    to: "APPROVED",
    actorId: manager.id,
    summary: "approved the request",
    visibleToRequester: true,
    data: { ...plan, approvedAt: new Date() },
  });
  if (!done) return CHANGED;

  await notifyUsers([plan.assignedToId], id, `New task: ${request.title}`);
  await emailRequester(
    id,
    "Good news: your request was approved and is now in the work queue.",
  );
  refresh();
  return {};
}

export async function returnRequest(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const manager = await requireRole("MANAGER");
  const request = await getRequestFor(manager, id);
  const { data, problem } = parseForm(
    z.object({
      remark: requiredText(2000),
      intent: z.enum(["info", "reject"]),
    }),
    formData,
  );
  if (problem) return problem;

  const reject = data.intent === "reject";
  const done = await moveRequest({
    id,
    from: ["SUBMITTED", "INFO_NEEDED"],
    to: reject ? "REJECTED" : "INFO_NEEDED",
    actorId: manager.id,
    summary: reject ? "did not approve the request" : "asked for more details",
    remark: data.remark,
    visibleToRequester: true,
  });
  if (!done) return CHANGED;

  await notifyUsers(
    [request.link.createdById],
    id,
    `${reject ? "Rejected" : "More info needed"}: ${request.title}`,
  );
  await emailRequester(
    id,
    reject
      ? `Your request was not approved. The manager wrote:\n\n${data.remark}`
      : `The manager needs more details before deciding:\n\n${data.remark}\n\nPlease open your request and change it.`,
  );
  refresh();
  return {};
}

export async function updatePlan(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const manager = await requireRole("MANAGER");
  const request = await getRequestFor(manager, id);
  const { plan, problem } = await readPlan(formData);
  if (problem) return problem;

  if (!(await changePlan(id, manager.id, plan))) return CHANGED;
  await notifyUsers(
    [plan.assignedToId, request.assignedToId],
    id,
    plan.assignedToId === request.assignedToId
      ? `Plan changed: ${request.title}`
      : `Task moved to another developer: ${request.title}`,
  );
  refresh();
  return { ok: "Plan saved." };
}

export async function verifyRequest(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const manager = await requireRole("MANAGER");
  const request = await getRequestFor(manager, id);
  const { data, problem } = parseForm(
    z.object({
      intent: z.enum(["close", "reopen"]),
      remark: optionalText(2000),
    }),
    formData,
  );
  if (problem) return problem;

  const close = data.intent === "close";
  if (!close && !data.remark) {
    return {
      error: "Write what still needs to be corrected.",
      fields: { remark: "Please fill this in." },
    };
  }

  const done = await moveRequest({
    id,
    from: ["COMPLETED"],
    to: close ? "CLOSED" : "REOPENED",
    actorId: manager.id,
    summary: close ? "checked the work and closed it" : "sent the work back",
    remark: data.remark,
    visibleToRequester: close && !data.remark, // remarks here are for the developer
    data: close
      ? { closedAt: new Date(), awaitingReply: false }
      : { completedAt: null },
  });
  if (!done) return CHANGED;

  await notifyUsers(
    [request.assignedToId],
    id,
    `${close ? "Closed" : "Reopened"}: ${request.title}`,
  );
  if (close) await emailRequester(id, "Your request is finished. Thank you!");
  refresh();
  return {};
}

// ---------- Developer (and the manager, for hold and continue) ----------

export async function moveTask(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const request = await getRequestFor(user, id);
  const { data, problem } = parseForm(
    z.object({
      intent: z.enum(["start", "hold", "complete"]),
      note: optionalText(3000),
    }),
    formData,
  );
  if (problem) return problem;

  const isDeveloper = request.assignedToId === user.id;
  const managerMay = user.role === "MANAGER" && data.intent !== "complete";
  if (!isDeveloper && !managerMay)
    return { error: "This task belongs to someone else." };

  if (data.intent !== "start" && !data.note) {
    return {
      error:
        data.intent === "hold"
          ? "Write why it is paused."
          : "Write what you finished.",
      fields: { note: "Please fill this in." },
    };
  }

  const moves = {
    start: {
      from: ["APPROVED", "REOPENED", "ON_HOLD"],
      to: "IN_PROGRESS",
      summary:
        request.status === "ON_HOLD"
          ? "continued the work"
          : "started the work",
    },
    hold: { from: ["IN_PROGRESS"], to: "ON_HOLD", summary: "paused the work" },
    complete: {
      from: ["IN_PROGRESS"],
      to: "COMPLETED",
      summary: "finished the work",
    },
  } as const;
  const move = moves[data.intent];

  const done = await moveRequest({
    id,
    from: [...move.from],
    to: move.to,
    actorId: user.id,
    summary: move.summary,
    remark: data.intent === "start" ? null : data.note,
    visibleToRequester: data.intent === "start",
    data:
      data.intent === "complete"
        ? { completedAt: new Date(), completionNote: data.note }
        : undefined,
  });
  if (!done) return CHANGED;

  if (data.intent === "complete") {
    await notifyManagers(id, `Ready to verify: ${request.title}`);
  } else if (data.intent === "hold") {
    if (isDeveloper) await notifyManagers(id, `On hold: ${request.title}`);
    else
      await notifyUsers(
        [request.assignedToId],
        id,
        `On hold: ${request.title}`,
      );
  }
  refresh();
  return {};
}

export async function saveTechNotes(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const developer = await requireRole("DEVELOPER");
  await getRequestFor(developer, id); // stops here if this is not their request
  const { data, problem } = parseForm(
    z.object({
      techNotes: optionalText(5000),
      techStack: optionalText(300),
      estimateHours: z
        .union([
          z.literal(""),
          z.coerce.number().positive("Use a number above 0.").max(5000),
        ])
        .optional()
        .transform((value) => value || null),
    }),
    formData,
  );
  if (problem) return problem;

  await prisma.workRequest.update({ where: { id }, data });
  refresh();
  return { ok: "Notes saved." };
}

// ---------- Messages to the requester ----------

export async function postMessage(
  id: string,
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const request = await getRequestFor(user, id);
  if (FINISHED_STATUSES.includes(request.status)) {
    return { error: "This request is finished, so messages are closed." };
  }
  const { data, problem } = parseForm(
    z.object({ body: requiredText(3000), kind: z.enum(["QUERY", "UPDATE"]) }),
    formData,
  );
  if (problem) return problem;

  const isQuestion = data.kind === "QUERY";
  await prisma.workRequest.update({
    where: { id },
    data: {
      ...(isQuestion ? { awaitingReply: true } : {}),
      messages: {
        create: { authorId: user.id, kind: data.kind, body: data.body },
      },
    },
  });
  await emailRequester(
    id,
    `${user.name} ${isQuestion ? "asked you a question" : "posted an update"}:\n\n${data.body}`,
  );
  refresh();
  return { ok: isQuestion ? "Question sent." : "Update posted." };
}
