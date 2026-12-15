import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import {
  Badge,
  Card,
  Deadline,
  Empty,
  PageHeader,
  PriorityBadge,
  StatusBadge,
} from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import {
  formatHours,
  isoToDay,
  startOfDay,
  startOfWeek,
  todayISO,
} from "@/lib/dates";
import { QUEUE_STATUSES } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { overdueWhere } from "@/lib/requests";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  return user.role === "MANAGER" ? (
    <ManagerDashboard name={user.name} />
  ) : (
    <DeveloperDashboard id={user.id} name={user.name} />
  );
}

// A number with a name. It is a link, so a number always leads to its list.
function Stat({
  label,
  value,
  href,
  alarm,
}: {
  label: string;
  value: ReactNode;
  href: string;
  alarm?: boolean;
}) {
  return (
    <Link href={href} className="card p-4 hover:border-accent">
      <span className="block text-sm text-muted">{label}</span>
      <span
        className={`mt-1 block text-3xl font-semibold ${alarm ? "text-bad" : ""}`}
      >
        {value}
      </span>
    </Link>
  );
}

const withPerson = { link: { include: { department: true } } } as const;

async function ManagerDashboard({ name }: { name: string }) {
  const monthStart = startOfDay(`${todayISO().slice(0, 7)}-01`);
  const [fresh, active, late, verify, closed, toDecide, toVerify, lateTasks] =
    await Promise.all([
      prisma.workRequest.count({ where: { status: "SUBMITTED" } }),
      prisma.workRequest.count({ where: { status: { in: QUEUE_STATUSES } } }),
      prisma.workRequest.count({ where: overdueWhere() }),
      prisma.workRequest.count({ where: { status: "COMPLETED" } }),
      prisma.workRequest.count({
        where: { status: "CLOSED", closedAt: { gte: monthStart } },
      }),
      prisma.workRequest.findMany({
        where: { status: "SUBMITTED" },
        include: withPerson,
        orderBy: { submittedAt: "asc" },
        take: 6,
      }),
      prisma.workRequest.findMany({
        where: { status: "COMPLETED" },
        include: withPerson,
        orderBy: { completedAt: "asc" },
        take: 6,
      }),
      prisma.workRequest.findMany({
        where: overdueWhere(),
        include: withPerson,
        orderBy: { finalDeadline: "asc" },
        take: 6,
      }),
    ]);

  return (
    <>
      <PageHeader
        title={`Hello, ${name}`}
        intro={
          fresh + verify > 0
            ? `${fresh + verify} ${fresh + verify === 1 ? "request needs" : "requests need"} your decision.`
            : "Nothing is waiting for your decision."
        }
      />
      <div className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
        <Stat label="New" value={fresh} href="/requests?view=new" />
        <Stat label="To verify" value={verify} href="/requests?view=verify" />
        <Stat label="In work" value={active} href="/requests?view=active" />
        <Stat
          label="Late"
          value={late}
          href="/requests?view=late"
          alarm={late > 0}
        />
        <Stat
          label="Closed this month"
          value={closed}
          href="/requests?view=done"
        />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card title="New requests">
          <TaskList tasks={toDecide} empty="No new requests." />
        </Card>
        <Card title="Finished work to verify">
          <TaskList tasks={toVerify} empty="Nothing to verify." />
        </Card>
        {lateTasks.length > 0 && (
          <Card title="Late tasks" className="lg:col-span-2">
            <TaskList tasks={lateTasks} empty="" />
          </Card>
        )}
      </div>
    </>
  );
}

async function DeveloperDashboard({ id, name }: { id: string; name: string }) {
  const today = todayISO();
  const mine = { assignedToId: id, status: { in: QUEUE_STATUSES } };
  const [queue, queueSize, questions, week, loggedToday] = await Promise.all([
    prisma.workRequest.findMany({
      where: mine,
      include: withPerson,
      orderBy: { position: "asc" },
      take: 6,
    }),
    prisma.workRequest.count({ where: mine }),
    prisma.workRequest.count({ where: { ...mine, awaitingReply: true } }),
    prisma.dailyLog.aggregate({
      where: {
        userId: id,
        date: { gte: isoToDay(startOfWeek(today)), lte: isoToDay(today) },
      },
      _sum: { minutes: true },
    }),
    prisma.dailyLog.aggregate({
      where: { userId: id, date: isoToDay(today) },
      _sum: { minutes: true },
    }),
  ]);
  // The first task that can be worked on now. Paused tasks are skipped.
  const next = queue.find((task) => task.status !== "ON_HOLD");
  const todayMinutes = loggedToday._sum.minutes ?? 0;

  return (
    <>
      <PageHeader
        title={`Hello, ${name}`}
        intro={
          todayMinutes > 0
            ? `You logged ${formatHours(todayMinutes)} today.`
            : "You have not logged any work today."
        }
      >
        <Link href="/calendar" className="btn btn-primary">
          Log today&apos;s work
        </Link>
      </PageHeader>

      {next ? (
        <section className="card mb-6 border-accent p-5 sm:p-6">
          <h2 className="text-sm font-medium text-accent">
            {next.status === "IN_PROGRESS"
              ? "You are working on"
              : "Do this next"}
          </h2>
          <Link
            href={`/requests/${next.id}`}
            className="mt-1 block text-xl font-semibold break-words hover:underline"
          >
            {next.title}
          </Link>
          <p className="mt-1 text-muted">
            {next.link.requesterName}, {next.link.department.name}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
            <StatusBadge status={next.status} />
            {next.finalPriority && (
              <PriorityBadge priority={next.finalPriority} />
            )}
            {next.finalDeadline && <Deadline date={next.finalDeadline} />}
          </div>
        </section>
      ) : (
        <div className="mb-6">
          <Empty title="No task is waiting for you">
            New tasks appear here when the manager approves a request.
          </Empty>
        </div>
      )}

      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Tasks in your queue" value={queueSize} href="/tasks" />
        <Stat
          label="Logged this week"
          value={formatHours(week._sum.minutes ?? 0)}
          href="/calendar"
        />
        <Stat
          label="Questions without an answer"
          value={questions}
          href="/tasks"
        />
      </div>

      {queue.length > 1 && (
        <Card
          title="Your queue"
          action={
            <Link href="/tasks" className="link text-sm">
              See all tasks
            </Link>
          }
        >
          <TaskList tasks={queue} empty="" />
        </Card>
      )}
    </>
  );
}

type Task = Prisma.WorkRequestGetPayload<{ include: typeof withPerson }>;

function TaskList({ tasks, empty }: { tasks: Task[]; empty: string }) {
  if (tasks.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <ul className="divide-y divide-line">
      {tasks.map((task) => (
        <li
          key={task.id}
          className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 text-sm first:pt-0 last:pb-0"
        >
          <div className="min-w-0">
            <Link href={`/requests/${task.id}`} className="link">
              {task.position && (
                <span className="mr-2 tabular-nums">{task.position}.</span>
              )}
              {task.title}
            </Link>
            <span className="block text-muted">
              {task.link.requesterName}, {task.link.department.name}
            </span>
          </div>
          <div className="flex items-center gap-3">
            {task.awaitingReply && (
              <Badge tone="warn">Waiting for answer</Badge>
            )}
            <PriorityBadge
              priority={task.finalPriority ?? task.requestedPriority}
            />
            <Deadline
              date={task.finalDeadline ?? task.requestedDeadline}
              open={task.status !== "COMPLETED"}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
