import "server-only";
import { addDays, isoToDay, todayISO } from "@/lib/dates";
import { QUEUE_STATUSES } from "@/lib/labels";
import { notifyManagers, notifyUsers } from "@/lib/notify";
import { prisma } from "@/lib/prisma";

// Tells the developer and managers about deadlines: once when 2 days or
// less are left, and once when the deadline has passed.
export async function sendDeadlineReminders() {
  const today = isoToDay(todayISO());
  const soon = isoToDay(addDays(todayISO(), 2));

  const tasks = await prisma.workRequest.findMany({
    where: {
      status: { in: QUEUE_STATUSES },
      OR: [
        { finalDeadline: { lt: today }, overdueSentAt: null },
        { finalDeadline: { gte: today, lte: soon }, dueSoonSentAt: null },
      ],
    },
  });

  for (const task of tasks) {
    const late = task.finalDeadline! < today;
    const field = late ? "overdueSentAt" : "dueSoonSentAt";
    const text = late
      ? `Deadline passed: ${task.title}`
      : `Deadline is near: ${task.title}`;

    // Mark first. If two checks run together, only one of them continues.
    const marked = await prisma.workRequest.updateMany({
      where: { id: task.id, [field]: null },
      data: { [field]: new Date() },
    });
    if (marked.count === 0) continue;
    await notifyUsers([task.assignedToId], task.id, text);
    await notifyManagers(task.id, text);
  }
}
