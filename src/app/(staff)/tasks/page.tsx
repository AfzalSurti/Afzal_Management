import type { Metadata } from "next";
import Link from "next/link";
import {
  Badge,
  Deadline,
  Empty,
  PageHeader,
  PriorityBadge,
  StatusBadge,
} from "@/components/ui";
import { QUEUE_STATUSES } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "My tasks" };

export default async function TasksPage() {
  const user = await requireRole("DEVELOPER");
  const include = { link: { include: { department: true } } } as const;
  const [queue, done] = await Promise.all([
    prisma.workRequest.findMany({
      where: { assignedToId: user.id, status: { in: QUEUE_STATUSES } },
      orderBy: { position: "asc" },
      include,
    }),
    prisma.workRequest.findMany({
      where: { assignedToId: user.id, status: { in: ["COMPLETED", "CLOSED"] } },
      orderBy: { completedAt: "desc" },
      take: 30,
      include,
    }),
  ]);

  return (
    <>
      <PageHeader
        title="My tasks"
        intro="In the order your manager set. Number 1 comes first."
      />

      {queue.length === 0 ? (
        <Empty title="Your queue is empty">
          New tasks appear here when the manager approves a request.
        </Empty>
      ) : (
        <ol className="space-y-2">
          {queue.map((task) => (
            <li
              key={task.id}
              className="card relative flex items-center gap-4 p-4 hover:border-accent"
            >
              <span className="w-8 shrink-0 text-center text-2xl font-semibold text-accent tabular-nums">
                {task.position}
              </span>
              <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
                <div className="min-w-0">
                  {/* after:inset-0 stretches the link over the whole card. */}
                  <Link
                    href={`/requests/${task.id}`}
                    className="text-base font-medium after:absolute after:inset-0"
                  >
                    {task.title}
                  </Link>
                  <span className="block text-muted">
                    {task.link.requesterName}, {task.link.department.name}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {task.awaitingReply && (
                    <Badge tone="warn">Waiting for answer</Badge>
                  )}
                  <StatusBadge status={task.status} />
                  {task.finalPriority && (
                    <PriorityBadge priority={task.finalPriority} />
                  )}
                  {task.finalDeadline && <Deadline date={task.finalDeadline} />}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}

      {done.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 font-semibold">Finished</h2>
          <ul className="card divide-y divide-line">
            {done.map((task) => (
              <li
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <Link href={`/requests/${task.id}`} className="link">
                  {task.title}
                </Link>
                <StatusBadge status={task.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
