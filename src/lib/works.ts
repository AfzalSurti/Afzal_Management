import "server-only";
import { notFound } from "next/navigation";
import type { Prisma } from "@/generated/prisma/client";
import { isoToDay, todayISO } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

type Viewer = { id: string; role: "MANAGER" | "DEVELOPER" };

// Managers see everybody's works and tasks. Developers see only their own.
export const worksFor = (user: Viewer): Prisma.WorkWhereInput =>
  user.role === "MANAGER" ? {} : { createdById: user.id };
export const tasksFor = (user: Viewer): Prisma.TaskWhereInput =>
  user.role === "MANAGER" ? {} : { userId: user.id };

export const lateWhere = (): Prisma.WorkWhereInput => ({
  finishedAt: null,
  dueDate: { lt: isoToDay(todayISO()) },
});

export async function getWorkFor(user: Viewer, id: string) {
  const work = await prisma.work.findFirst({
    where: { id, ...worksFor(user) },
    include: {
      createdBy: { select: { name: true } },
      tasks: {
        orderBy: { startedAt: "desc" },
        include: { user: { select: { name: true } } },
      },
    },
  });
  return work ?? notFound();
}

// The progress of a work is what its newest finished task says.
// 100 means the work is finished. Call this after every change to a task.
export async function updateProgress(
  tx: Prisma.TransactionClient,
  workId: string,
) {
  const newest = await tx.task.findFirst({
    where: { workId, endedAt: { not: null } },
    orderBy: { endedAt: "desc" },
  });
  const progress = newest?.progress ?? 0;
  const work = await tx.work.findUniqueOrThrow({ where: { id: workId } });
  await tx.work.update({
    where: { id: workId },
    data: {
      progress,
      finishedAt:
        progress === 100 ? (work.finishedAt ?? newest!.endedAt) : null,
    },
  });
}

// Minutes worked on each work: { workId: minutes }
export async function minutesByWork(ids: string[]) {
  const sums = await prisma.task.groupBy({
    by: ["workId"],
    where: { workId: { in: ids } },
    _sum: { minutes: true },
  });
  return new Map(sums.map((row) => [row.workId, row._sum.minutes ?? 0]));
}
