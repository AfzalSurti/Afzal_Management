import type { NextRequest } from "next/server";
import { formatTime, momentToISO, todayISO } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { PERIODS, periodStart } from "@/lib/reports";
import { getCurrentUser } from "@/lib/session";

// One value in a CSV file. People type these texts, and Excel runs text
// that starts with = + - @ as a formula, so we put a ' before it.
function cell(value: string | number | null | undefined) {
  let text = String(value ?? "");
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

// Every finished task of the chosen time, one row each.
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new Response("Please log in", { status: 401 });
  const params = request.nextUrl.searchParams;
  const key = params.get("period") ?? "";
  const period = Object.hasOwn(PERIODS, key) ? PERIODS[key] : PERIODS.month;
  const personId =
    user.role === "MANAGER" ? params.get("person") || undefined : user.id;

  const tasks = await prisma.task.findMany({
    where: {
      userId: personId,
      endedAt: { not: null },
      startedAt: { gte: periodStart(period.days) },
    },
    orderBy: { startedAt: "asc" },
    include: { user: { select: { name: true } }, work: true },
  });

  const rows = [
    [
      "Date",
      "Start",
      "Developer",
      "Work",
      "For",
      "Department",
      "Mobile",
      "What was done",
      "Hours",
      "Progress %",
      "Needed by",
    ],
    ...tasks.map((task) => [
      momentToISO(task.startedAt),
      formatTime(task.startedAt),
      task.user.name,
      task.work.title,
      task.work.personName,
      task.work.department,
      task.work.mobile,
      task.description,
      Number(((task.minutes ?? 0) / 60).toFixed(2)),
      task.progress,
      task.work.dueDate.toISOString().slice(0, 10),
    ]),
  ];
  // The first character tells Excel that the file is UTF-8, so every language works.
  const csv = `\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="tasks-${todayISO()}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
