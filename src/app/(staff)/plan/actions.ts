"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { isoToDay } from "@/lib/dates";
import { day, parseForm, requiredText, type FormState } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

// "" means: this box was left empty, so the manager has not decided yet.
const optionalNumber = (max: number) =>
  z
    .union([
      z.literal(""),
      z.coerce
        .number("Write a number.")
        .int("Use whole numbers.")
        .min(0, "Can't be below 0.")
        .max(max, `At most ${max}.`),
    ])
    .optional()
    .transform((value) => (value === "" ? undefined : value));

const planSchema = z.object({
  day,
  workId: requiredText(40),
  description: requiredText(1000),
});

// The developer plans one task for a day.
export async function addPlan(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireRole("DEVELOPER");
  const { data, problem } = parseForm(planSchema, formData);
  if (problem) return problem;

  // Only your own works, never somebody else's.
  const work = await prisma.work.findFirst({
    where: { id: data.workId, createdById: user.id },
  });
  if (!work) return { fields: { workId: "Choose one of your works." } };

  await prisma.plan.create({
    data: {
      day: isoToDay(data.day),
      workId: work.id,
      userId: user.id,
      description: data.description,
    },
  });
  refresh();
  return { ok: `Planned: ${work.title}.` };
}

// The developer removes a plan. Tasks already done for it stay.
export async function deletePlan(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireRole("DEVELOPER");
  const deleted = await prisma.plan.deleteMany({
    where: { id: String(formData.get("id")), userId: user.id },
  });
  if (!deleted.count) return { error: "This plan was not found." };
  refresh();
  return {};
}

const decisionSchema = z.object({
  position: optionalNumber(99),
  hours: optionalNumber(24),
  minutes: optionalNumber(59),
  note: z
    .string()
    .trim()
    .max(1000, "Please keep this under 1000 characters.")
    .optional()
    .transform((value) => value || null),
});

// The manager says: in which order, and for how long.
export async function decidePlan(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  await requireRole("MANAGER");
  const { data, problem } = parseForm(decisionSchema, formData);
  if (problem) return problem;

  const noTime = data.hours === undefined && data.minutes === undefined;
  const minutes = noTime ? null : (data.hours ?? 0) * 60 + (data.minutes ?? 0);
  if (minutes !== null && (minutes < 1 || minutes > 24 * 60))
    return { fields: { hours: "Give between 1 minute and 24 hours." } };

  const updated = await prisma.plan.updateMany({
    where: { id: String(formData.get("id")) },
    data: {
      position: data.position ?? null,
      minutes,
      note: data.note,
      decidedAt: new Date(),
    },
  });
  if (!updated.count) return { error: "This plan was not found." };
  refresh();
  return { ok: "Saved." };
}
