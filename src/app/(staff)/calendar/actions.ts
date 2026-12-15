"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { addDays, isoToDay, todayISO } from "@/lib/dates";
import { day, parseForm, requiredText, type FormState } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

const EDIT_DAYS = 7; // how far back a log may be added or changed

const logSchema = z.object({
  id: z.string().optional(), // empty = new entry
  date: day,
  requestId: requiredText(50),
  hours: z.coerce
    .number("Write the hours as a number.")
    .min(0.25, "At least a quarter of an hour.")
    .max(24, "A day has only 24 hours."),
  description: requiredText(3000),
});

const oldestDay = () => addDays(todayISO(), -EDIT_DAYS);

export async function saveLog(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireRole("DEVELOPER");
  const { data, problem } = parseForm(logSchema, formData);
  if (problem) return problem;

  if (data.date > todayISO())
    return { error: "You can't log work for a future day." };
  if (data.date < oldestDay()) {
    return {
      error: `You can add or change work up to ${EDIT_DAYS} days back.`,
    };
  }

  // The old entry must be yours, and also still be inside the 7 days.
  const old = data.id
    ? await prisma.dailyLog.findFirst({
        where: {
          id: data.id,
          userId: user.id,
          date: { gte: isoToDay(oldestDay()) },
        },
      })
    : null;
  if (data.id && !old)
    return { error: "This entry can't be changed any more." };

  const task = await prisma.workRequest.findFirst({
    where: { id: data.requestId, assignedToId: user.id },
  });
  // An old entry may keep its task, even if that task moved to someone else.
  if (!task && old?.requestId !== data.requestId) {
    return { error: "Choose one of your own tasks." };
  }

  const minutes = Math.round(data.hours * 60);
  const others = await prisma.dailyLog.aggregate({
    where: {
      userId: user.id,
      date: isoToDay(data.date),
      id: { not: data.id || undefined },
    },
    _sum: { minutes: true },
  });
  if ((others._sum.minutes ?? 0) + minutes > 24 * 60) {
    return { error: "This would be more than 24 hours in one day." };
  }

  const values = {
    date: isoToDay(data.date),
    requestId: data.requestId,
    minutes,
    description: data.description,
  };
  if (old)
    await prisma.dailyLog.update({ where: { id: old.id }, data: values });
  else await prisma.dailyLog.create({ data: { ...values, userId: user.id } });
  refresh();
  return { ok: "Work saved." };
}

export async function deleteLog(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireRole("DEVELOPER");
  const deleted = await prisma.dailyLog.deleteMany({
    where: {
      id: String(formData.get("id")),
      userId: user.id,
      date: { gte: isoToDay(oldestDay()) },
    },
  });
  if (!deleted.count) return { error: "This entry can't be deleted any more." };
  refresh();
  return {};
}
