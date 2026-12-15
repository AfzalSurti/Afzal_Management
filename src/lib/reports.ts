import "server-only";
import {
  addDays,
  dayToISO,
  isoToDay,
  momentToISO,
  startOfDay,
  todayISO,
} from "@/lib/dates";
import { prisma } from "@/lib/prisma";

export const PERIODS: Record<string, { label: string; days: number | null }> = {
  "30": { label: "Last 30 days", days: 30 },
  "90": { label: "Last 90 days", days: 90 },
  "365": { label: "Last 12 months", days: 365 },
  all: { label: "All time", days: null },
};

const DAY_MS = 86_400_000;

function addUp(rows: { name: string; value: number }[]) {
  const totals = new Map<string, number>();
  for (const { name, value } of rows)
    totals.set(name, (totals.get(name) ?? 0) + value);
  return [...totals]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

export async function loadReport(days: number | null) {
  const from = days ? addDays(todayISO(), -(days - 1)) : "2000-01-01";
  const [received, finished, logs] = await Promise.all([
    prisma.workRequest.findMany({
      where: { submittedAt: { gte: startOfDay(from) } },
      select: { link: { select: { department: { select: { name: true } } } } },
    }),
    prisma.workRequest.findMany({
      where: { status: "CLOSED", closedAt: { gte: startOfDay(from) } },
      select: { approvedAt: true, completedAt: true, finalDeadline: true },
    }),
    prisma.dailyLog.findMany({
      where: { date: { gte: isoToDay(from) } },
      select: {
        minutes: true,
        user: { select: { name: true } },
        request: { select: { id: true, title: true } },
      },
    }),
  ]);

  const buildDays = finished.flatMap((r) =>
    r.approvedAt && r.completedAt
      ? [(r.completedAt.getTime() - r.approvedAt.getTime()) / DAY_MS]
      : [],
  );
  const withDeadline = finished.filter((r) => r.completedAt && r.finalDeadline);
  const onTime = withDeadline.filter(
    (r) => momentToISO(r.completedAt!) <= dayToISO(r.finalDeadline!),
  ).length;

  // Two tasks can share a title, so add up by id and show the title after.
  const titles = new Map(
    logs.map((log) => [log.request.id, log.request.title]),
  );

  return {
    received: received.length,
    closed: finished.length,
    averageDays: buildDays.length
      ? buildDays.reduce((sum, d) => sum + d, 0) / buildDays.length
      : null,
    onTime,
    withDeadline: withDeadline.length,
    byDepartment: addUp(
      received.map((r) => ({ name: r.link.department.name, value: 1 })),
    ),
    byDeveloper: addUp(
      logs.map((log) => ({ name: log.user.name, value: log.minutes })),
    ),
    byTask: addUp(
      logs.map((log) => ({ name: log.request.id, value: log.minutes })),
    ).map(({ name, value }) => ({ id: name, name: titles.get(name)!, value })),
  };
}
