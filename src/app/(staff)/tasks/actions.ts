"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { parseForm, requiredText, type FormState } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { updateProgress } from "@/lib/works";

const LONGEST = 12 * 60; // a longer task was probably forgotten

// "" means: this box was left empty.
const numberBox = (max: number) =>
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

const resultSchema = z.object({
  hours: numberBox(24),
  minutes: numberBox(59),
  description: requiredText(3000),
  progress: z.coerce.number().int().min(0).max(100),
});

// The time typed by hand, or undefined when both boxes are empty.
function typedMinutes(data: { hours?: number; minutes?: number }) {
  if (data.hours === undefined && data.minutes === undefined) return undefined;
  return (data.hours ?? 0) * 60 + (data.minutes ?? 0);
}

const badTime = (minutes: number) =>
  minutes < 1
    ? "The time must be at least 1 minute."
    : minutes > 24 * 60
      ? "A day has only 24 hours."
      : null;

export async function startTask(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireRole("DEVELOPER");

  // Started from the Plan page? Then the plan says which work it is.
  const planId = formData.get("planId");
  const plan = planId
    ? await prisma.plan.findFirst({
        where: { id: String(planId), userId: user.id },
      })
    : null;
  if (planId && !plan) return { error: "This plan was not found." };

  const work = await prisma.work.findFirst({
    where: {
      id: plan ? plan.workId : String(formData.get("workId")),
      createdById: user.id,
    },
  });
  if (!work) return { error: "Choose a work first." };

  try {
    await prisma.task.create({
      data: {
        workId: work.id,
        userId: user.id,
        openFor: user.id,
        planId: plan?.id,
      },
    });
  } catch (error) {
    // openFor must be unique, so a second open task is refused (P2002).
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    )
      return { error: "You already have an open task. End it first." };
    throw error;
  }
  redirect("/tasks");
}

export async function endTask(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireRole("DEVELOPER");
  const { data, problem } = parseForm(resultSchema, formData);
  if (problem) return problem;

  const task = await prisma.task.findFirst({
    where: { id: String(formData.get("id")), openFor: user.id },
  });
  if (!task) return { error: "This task is already ended." };

  const now = new Date();
  const timer = Math.round((now.getTime() - task.startedAt.getTime()) / 60_000);
  const typed = typedMinutes(data);
  if (typed === undefined && timer > LONGEST)
    return {
      error: "This task was open for more than 12 hours. Write the real time.",
    };
  const minutes = typed ?? Math.max(1, timer);
  const timeProblem = badTime(minutes);
  if (timeProblem) return { error: timeProblem };

  // All steps succeed together, or none of them do.
  await prisma.$transaction(async (tx) => {
    const ended = await tx.task.updateMany({
      where: { id: task.id, openFor: user.id }, // a double click ends it once
      data: {
        endedAt: now,
        openFor: null,
        minutes,
        description: data.description,
        progress: data.progress,
      },
    });
    if (ended.count) await updateProgress(tx, task.workId);
  });
  refresh();
  return {};
}

export async function editTask(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireRole("DEVELOPER");
  const { data, problem } = parseForm(resultSchema, formData);
  if (problem) return problem;
  const minutes = typedMinutes(data) ?? 0;
  const timeProblem = badTime(minutes);
  if (timeProblem) return { error: timeProblem };

  const task = await prisma.task.findFirst({
    where: {
      id: String(formData.get("id")),
      userId: user.id,
      endedAt: { not: null },
    },
  });
  if (!task) return { error: "This task was not found." };
  await prisma.$transaction(async (tx) => {
    await tx.task.update({
      where: { id: task.id },
      data: {
        minutes,
        description: data.description,
        progress: data.progress,
      },
    });
    await updateProgress(tx, task.workId);
  });
  refresh();
  return { ok: "Changes saved." };
}

// Works for an open task too: "I started the wrong one".
export async function deleteTask(
  _: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireRole("DEVELOPER");
  const task = await prisma.task.findFirst({
    where: { id: String(formData.get("id")), userId: user.id },
  });
  if (!task) return { error: "This task was not found." };
  await prisma.$transaction(async (tx) => {
    await tx.task.delete({ where: { id: task.id } });
    await updateProgress(tx, task.workId);
  });
  refresh();
  return {};
}
