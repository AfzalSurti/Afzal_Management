import "server-only";
import { notFound } from "next/navigation";
import type { RequestStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { isoToDay, todayISO } from "@/lib/dates";
import { QUEUE_STATUSES } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

type Viewer = { id: string; role: "MANAGER" | "DEVELOPER" };

// Which requests may this person see? Managers: all. Developers: tasks
// assigned to them, and requests that came in through their own links.
export function visibleTo(user: Viewer): Prisma.WorkRequestWhereInput {
  if (user.role === "MANAGER") return {};
  return {
    OR: [{ assignedToId: user.id }, { link: { createdById: user.id } }],
  };
}

export async function getRequestFor(user: Viewer, id: string) {
  const request = await prisma.workRequest.findFirst({
    where: { id, ...visibleTo(user) },
    include: {
      link: { include: { department: true } },
      assignedTo: { select: { name: true } },
    },
  });
  return request ?? notFound();
}

export const overdueWhere = (): Prisma.WorkRequestWhereInput => ({
  status: { in: QUEUE_STATUSES },
  finalDeadline: { lt: isoToDay(todayISO()) },
});

// Makes a developer's task numbers 1, 2, 3… again without gaps.
async function renumber(tx: Prisma.TransactionClient, developerId: string) {
  const queue = await tx.workRequest.findMany({
    where: { assignedToId: developerId, status: { in: QUEUE_STATUSES } },
    orderBy: [
      { position: { sort: "asc", nulls: "last" } },
      { approvedAt: "asc" },
    ],
    select: { id: true, position: true },
  });
  for (const [index, task] of queue.entries()) {
    if (task.position !== index + 1) {
      await tx.workRequest.update({
        where: { id: task.id },
        data: { position: index + 1 },
      });
    }
  }
}

// EVERY status change goes through here, so the rules live in one place:
// the change only happens if the request is still in an expected status,
// history is always written, and task numbers stay correct.
export async function moveRequest(input: {
  id: string;
  from: RequestStatus[];
  to: RequestStatus;
  actorId: string | null;
  summary: string;
  remark?: string | null;
  visibleToRequester?: boolean;
  data?: Prisma.WorkRequestUncheckedUpdateManyInput;
}) {
  // A transaction: all of these steps succeed together, or none of them do.
  return prisma.$transaction(async (tx) => {
    const leavesQueue = !QUEUE_STATUSES.includes(input.to);
    const changed = await tx.workRequest.updateMany({
      where: { id: input.id, status: { in: input.from } },
      data: {
        ...input.data,
        status: input.to,
        ...(leavesQueue ? { position: null } : {}),
      },
    });
    if (changed.count === 0) return false; // someone else changed it first

    await tx.activity.create({
      data: {
        requestId: input.id,
        actorId: input.actorId,
        summary: input.summary,
        remark: input.remark,
        visibleToRequester: input.visibleToRequester ?? false,
      },
    });

    const { assignedToId } = await tx.workRequest.findUniqueOrThrow({
      where: { id: input.id },
    });
    if (assignedToId) await renumber(tx, assignedToId);
    return true;
  });
}

export async function changePlan(
  id: string,
  actorId: string,
  data: {
    finalPriority: Prisma.WorkRequestUncheckedUpdateInput["finalPriority"];
    finalDeadline: Date;
    assignedToId: string;
    managerNote: string | null;
  },
) {
  return prisma.$transaction(async (tx) => {
    const before = await tx.workRequest.findFirst({
      where: { id, status: { in: QUEUE_STATUSES } },
    });
    if (!before) return false;

    const newDeveloper = before.assignedToId !== data.assignedToId;
    const newDeadline =
      before.finalDeadline?.getTime() !== data.finalDeadline.getTime();

    await tx.workRequest.update({
      where: { id },
      data: {
        ...data,
        ...(newDeveloper ? { position: null } : {}), // goes to the end of the new queue
        ...(newDeadline ? { dueSoonSentAt: null, overdueSentAt: null } : {}),
      },
    });
    await tx.activity.create({
      data: {
        requestId: id,
        actorId,
        summary: "changed the plan",
        remark: data.managerNote,
      },
    });
    await renumber(tx, data.assignedToId);
    if (newDeveloper && before.assignedToId) {
      await renumber(tx, before.assignedToId);
    }
    return true;
  });
}

export async function saveQueueOrder(developerId: string, ids: string[]) {
  return prisma.$transaction(async (tx) => {
    const queue = await tx.workRequest.findMany({
      where: { assignedToId: developerId, status: { in: QUEUE_STATUSES } },
      select: { id: true },
    });
    const known = new Set(queue.map((task) => task.id));
    const sameTasks =
      ids.length === known.size &&
      new Set(ids).size === ids.length &&
      ids.every((id) => known.has(id));
    if (!sameTasks) return false; // the list changed while the manager was dragging

    for (const [index, id] of ids.entries()) {
      await tx.workRequest.update({
        where: { id },
        data: { position: index + 1 },
      });
    }
    return true;
  });
}
