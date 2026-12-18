import "server-only";
import { addDays, momentToISO, startOfDay, todayISO } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export const PERIODS: Record<string, { label: string; days: number | null }> = {
  today: { label: "Today", days: 1 },
  week: { label: "Last 7 days", days: 7 },
  month: { label: "Last 30 days", days: 30 },
  all: { label: "All time", days: null },
};

export const periodStart = (days: number | null) =>
  startOfDay(days ? addDays(todayISO(), -(days - 1)) : "2000-01-01");

// Adds up the values per name, biggest first.
function addUp(rows: { key: string; name: string; value: number }[]) {
  const totals = new Map<string, { name: string; value: number }>();
  for (const { key, name, value } of rows) {
    const row = totals.get(key) ?? { name, value: 0 };
    row.value += value;
    totals.set(key, row);
  }
  return [...totals]
    .map(([key, row]) => ({ key, ...row }))
    .sort((a, b) => b.value - a.value);
}

// userId = only this person's numbers. Empty = everyone.
export async function loadReport(days: number | null, userId?: string) {
  const from = periodStart(days);
  const [tasks, added, finished, open] = await Promise.all([
    prisma.task.findMany({
      where: { userId, endedAt: { not: null }, startedAt: { gte: from } },
      select: {
        minutes: true,
        startedAt: true,
        user: { select: { id: true, name: true } },
        work: { select: { id: true, title: true, department: true } },
      },
    }),
    prisma.work.count({
      where: { createdById: userId, createdAt: { gte: from } },
    }),
    prisma.work.findMany({
      where: { createdById: userId, finishedAt: { gte: from } },
      select: { finishedAt: true, dueDate: true },
    }),
    prisma.work.findMany({
      where: { createdById: userId, finishedAt: null },
      select: {
        id: true,
        title: true,
        personName: true,
        dueDate: true,
        progress: true,
      },
      orderBy: { dueDate: "asc" },
    }),
  ]);

  const minutes = (task: (typeof tasks)[number]) => task.minutes ?? 0;
  return {
    minutes: tasks.reduce((sum, task) => sum + minutes(task), 0),
    taskCount: tasks.length,
    added,
    finished: finished.length,
    onTime: finished.filter(
      (work) =>
        momentToISO(work.finishedAt!) <=
        work.dueDate.toISOString().slice(0, 10),
    ).length,
    open,
    byPerson: addUp(
      tasks.map((t) => ({
        key: t.user.id,
        name: t.user.name,
        value: minutes(t),
      })),
    ),
    byWork: addUp(
      tasks.map((t) => ({
        key: t.work.id,
        name: t.work.title,
        value: minutes(t),
      })),
    ),
    byDepartment: addUp(
      tasks.map((t) => ({
        key: t.work.department,
        name: t.work.department,
        value: minutes(t),
      })),
    ),
    byDay: addUp(
      tasks.map((t) => {
        const day = momentToISO(t.startedAt);
        return { key: day, name: day, value: minutes(t) };
      }),
    ).sort((a, b) => b.key.localeCompare(a.key)),
  };
}
