"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { addDays, isoToDay, momentToISO, todayISO } from "@/lib/dates";
import { parseForm, requiredText, type FormState } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

const workSchema = z.object({
  personName: requiredText(100),
  department: requiredText(80),
  mobile: z
    .union([
      z.literal(""),
      z
        .string()
        .trim()
        .regex(/^\+?[0-9 ()-]{7,20}$/, "Please enter a valid mobile number."),
    ])
    .optional()
    .transform((value) => value || null),
  title: requiredText(150),
  description: requiredText(5000),
  days: z.coerce
    .number("Write the number of days.")
    .int("Use whole days.")
    .min(1, "At least 1 day.")
    .max(730, "At most 730 days."),
});

export async function addWork(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireRole("DEVELOPER");
  const { data, problem } = parseForm(workSchema, formData);
  if (problem) return problem;

  // The date of today is saved by the database itself (createdAt).
  await prisma.work.create({
    data: {
      ...data,
      dueDate: isoToDay(addDays(todayISO(), data.days)),
      createdById: user.id,
    },
  });
  refresh();
  return { ok: `"${data.title}" is added.` };
}

export async function editWork(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireRole("DEVELOPER");
  const { data, problem } = parseForm(workSchema, formData);
  if (problem) return problem;

  const work = await prisma.work.findFirst({
    where: { id: String(formData.get("id")), createdById: user.id },
  });
  if (!work) return { error: "This work was not found." };
  await prisma.work.update({
    where: { id: work.id },
    data: {
      ...data,
      // Still counted from the day the work was added.
      dueDate: isoToDay(addDays(momentToISO(work.createdAt), data.days)),
    },
  });
  refresh();
  return { ok: "Changes saved." };
}

export async function deleteWork(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireRole("DEVELOPER");
  const deleted = await prisma.work.deleteMany({
    where: {
      id: String(formData.get("id")),
      createdById: user.id,
      tasks: { none: {} }, // never lose hours that were already worked
    },
  });
  if (!deleted.count)
    return { error: "This work already has tasks, so it can't be deleted." };
  redirect("/works");
}
