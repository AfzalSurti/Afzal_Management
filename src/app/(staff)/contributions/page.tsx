import type { Metadata } from "next";
import Link from "next/link";
import { Empty, PageHeader, StatusBadge } from "@/components/ui";
import { dayToISO, formatDay, formatHours } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "My contributions" };

export default async function ContributionsPage() {
  const user = await requireRole("DEVELOPER");
  const logs = await prisma.dailyLog.findMany({
    where: { userId: user.id },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    include: { request: { select: { id: true, title: true, status: true } } },
  });

  // Puts the entries into one group per task. Newest work comes first.
  const tasks = [...Map.groupBy(logs, (log) => log.requestId).values()];
  const total = logs.reduce((sum, log) => sum + log.minutes, 0);
  const days = new Set(logs.map((log) => dayToISO(log.date))).size;

  return (
    <>
      <PageHeader
        title="My contributions"
        intro={
          logs.length > 0
            ? `${formatHours(total)} on ${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}, over ${days} ${days === 1 ? "day" : "days"}.`
            : "Everything you worked on, task by task."
        }
      />
      {tasks.length === 0 ? (
        <Empty title="Nothing logged yet">
          <Link href="/calendar" className="link">
            Write your first daily log
          </Link>
        </Empty>
      ) : (
        <div className="space-y-3">
          {tasks.map((entries) => {
            const { request } = entries[0];
            const minutes = entries.reduce((sum, log) => sum + log.minutes, 0);
            const first = formatDay(entries[entries.length - 1].date);
            const last = formatDay(entries[0].date);
            return (
              <details key={request.id} className="card p-4">
                <summary>
                  <span className="inline-flex w-[calc(100%-1.5rem)] flex-wrap items-center justify-between gap-3 align-middle">
                    <span>
                      <span className="font-medium">{request.title}</span>
                      <span className="block text-sm text-muted">
                        {first === last ? first : `${first} to ${last}`}
                      </span>
                    </span>
                    <span className="flex items-center gap-3">
                      <StatusBadge status={request.status} />
                      <span className="font-semibold tabular-nums">
                        {formatHours(minutes)}
                      </span>
                    </span>
                  </span>
                </summary>
                <ul className="mt-4 divide-y divide-line border-t border-line text-sm">
                  {entries.map((log) => (
                    <li
                      key={log.id}
                      className="grid gap-1 py-3 sm:grid-cols-[8rem_1fr_4rem]"
                    >
                      <span className="text-muted">{formatDay(log.date)}</span>
                      <span className="break-words whitespace-pre-line">
                        {log.description}
                      </span>
                      <span className="tabular-nums sm:text-right">
                        {formatHours(log.minutes)}
                      </span>
                    </li>
                  ))}
                </ul>
                <Link href={`/requests/${request.id}`} className="link text-sm">
                  Open the task
                </Link>
              </details>
            );
          })}
        </div>
      )}
    </>
  );
}
