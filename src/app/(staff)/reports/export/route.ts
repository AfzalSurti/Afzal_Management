import { dayToISO, momentToISO, todayISO } from "@/lib/dates";
import { PRIORITY, refNo, STATUS, WORK_TYPE } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

// One value in a CSV file. Requesters write some of these texts, and Excel
// runs text that starts with = + - @ as a formula, so we put a ' before it.
function cell(value: string | number | null | undefined) {
  let text = String(value ?? "");
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export async function GET() {
  await requireRole("MANAGER");
  const requests = await prisma.workRequest.findMany({
    orderBy: { number: "asc" },
    include: {
      link: { include: { department: true } },
      assignedTo: { select: { name: true } },
      dailyLogs: { select: { minutes: true } },
    },
  });

  const moment = (value: Date | null) => value && momentToISO(value);
  const rows = [
    [
      "Number",
      "Title",
      "Type",
      "Person",
      "Department",
      "Status",
      "Priority",
      "Developer",
      "Received",
      "Approved",
      "Deadline",
      "Finished",
      "Closed",
      "Hours",
    ],
    ...requests.map((r) => [
      refNo(r),
      r.title,
      WORK_TYPE[r.workType],
      r.link.requesterName,
      r.link.department.name,
      STATUS[r.status].label,
      PRIORITY[r.finalPriority ?? r.requestedPriority].label,
      r.assignedTo?.name,
      moment(r.submittedAt),
      moment(r.approvedAt),
      r.finalDeadline && dayToISO(r.finalDeadline),
      moment(r.completedAt),
      moment(r.closedAt),
      Number(
        (r.dailyLogs.reduce((sum, log) => sum + log.minutes, 0) / 60).toFixed(
          2,
        ),
      ),
    ]),
  ];
  // The first character tells Excel that the file is UTF-8, so every language works.
  const csv = `﻿${rows.map((row) => row.map(cell).join(",")).join("\r\n")}`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="work-requests-${todayISO()}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
