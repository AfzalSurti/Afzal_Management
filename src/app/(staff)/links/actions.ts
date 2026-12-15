"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { z } from "zod";
import { isoToDay, todayISO } from "@/lib/dates";
import {
  day,
  optionalEmail,
  parseForm,
  requiredText,
  type FormState,
} from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

const linkSchema = z.object({
  requesterName: requiredText(100),
  departmentId: requiredText(50),
  contactEmail: optionalEmail,
  expiresAt: z
    .union([z.literal(""), day])
    .optional()
    .refine(
      (value) => !value || value >= todayISO(),
      "Choose today or a later day.",
    ),
});

export async function createLink(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const { data, problem } = parseForm(linkSchema, formData);
  if (problem) return problem;

  const department = await prisma.department.findUnique({
    where: { id: data.departmentId },
  });
  if (!department) return { error: "Choose a department from the list." };

  await prisma.requestLink.create({
    data: {
      // 24 random bytes: impossible to guess, safe inside an address.
      token: randomBytes(24).toString("base64url"),
      requesterName: data.requesterName,
      departmentId: department.id,
      contactEmail: data.contactEmail,
      expiresAt: data.expiresAt ? isoToDay(data.expiresAt) : null,
      createdById: user.id,
    },
  });
  refresh(); // show the new link in the list
  return {
    ok: `Link for ${data.requesterName} is ready. Copy it from the list.`,
  };
}

export async function toggleLink(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const link = await prisma.requestLink.findFirst({
    where: {
      id: String(formData.get("id")),
      ...(user.role === "MANAGER" ? {} : { createdById: user.id }),
    },
  });
  if (!link) return { error: "This link was not found." };

  await prisma.requestLink.update({
    where: { id: link.id },
    data: { disabledAt: link.disabledAt ? null : new Date() },
  });
  refresh();
  return {};
}
