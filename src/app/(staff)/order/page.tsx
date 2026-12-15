import type { Metadata } from "next";
import Link from "next/link";
import {
  Deadline,
  Empty,
  PageHeader,
  PriorityBadge,
  StatusBadge,
} from "@/components/ui";
import { QUEUE_STATUSES } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import { QueueList } from "./queue-list";

export const metadata: Metadata = { title: "Task order" };

export default async function OrderPage() {
  await requireRole("MANAGER");
  const developers = await prisma.user.findMany({
    where: { tasks: { some: { status: { in: QUEUE_STATUSES } } } },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      tasks: {
        where: { status: { in: QUEUE_STATUSES } },
        orderBy: { position: "asc" },
        include: { link: { include: { department: true } } },
      },
    },
  });

  return (
    <>
      <PageHeader
        title="Task order"
        intro="Drag a task by its dots to change what is done first. Number 1 is next."
      />
      {developers.length === 0 ? (
        <Empty title="No tasks in the queue">
          Approve a request and it will appear here.
        </Empty>
      ) : (
        <div className="space-y-10">
          {developers.map((developer) => (
            <section key={developer.id}>
              <h2 className="mb-3 font-semibold">{developer.name}</h2>
              <QueueList
                developerId={developer.id}
                items={developer.tasks.map((task) => ({
                  id: task.id,
                  title: task.title,
                  content: (
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
                      <div className="min-w-0">
                        <Link href={`/requests/${task.id}`} className="link">
                          {task.title}
                        </Link>
                        <span className="block text-muted">
                          {task.link.requesterName}, {task.link.department.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={task.status} />
                        {task.finalPriority && (
                          <PriorityBadge priority={task.finalPriority} />
                        )}
                        {task.finalDeadline && (
                          <Deadline date={task.finalDeadline} />
                        )}
                      </div>
                    </div>
                  ),
                }))}
              />
            </section>
          ))}
        </div>
      )}
    </>
  );
}
