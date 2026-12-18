import type { Metadata } from "next";
import Link from "next/link";
import { CurrentTask } from "@/components/current-task";
import { BarList, Figures, OpenWorks } from "@/components/report";
import { Timer } from "@/components/timer";
import { Card, PageHeader } from "@/components/ui";
import { formatHours, formatTime, startOfDay, todayISO } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { loadReport } from "@/lib/reports";
import { requireUser } from "@/lib/session";
import { lateWhere } from "@/lib/works";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  return user.role === "MANAGER" ? (
    <ManagerDashboard name={user.name} />
  ) : (
    <DeveloperDashboard id={user.id} name={user.name} />
  );
}

async function DeveloperDashboard({ id, name }: { id: string; name: string }) {
  const [today, week] = await Promise.all([
    loadReport(1, id),
    loadReport(7, id),
  ]);
  return (
    <>
      <PageHeader
        title={`Hello, ${name}`}
        intro={
          today.minutes
            ? `You worked ${formatHours(today.minutes)} today.`
            : "No finished task today yet."
        }
      />
      <div className="mb-8">
        <CurrentTask userId={id} />
      </div>
      <h2 className="mb-3 text-lg font-semibold">Last 7 days</h2>
      <div className="mb-6">
        <Figures report={week} />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <OpenWorks works={week.open} />
        <Card
          title="Time per work"
          action={
            <Link href="/reports" className="link text-sm">
              Full report
            </Link>
          }
        >
          <BarList
            rows={week.byWork}
            empty="No tasks in the last 7 days."
            link={(key) => `/works/${key}`}
          />
        </Card>
      </div>
    </>
  );
}

async function ManagerDashboard({ name }: { name: string }) {
  const [working, todayTasks, late, week] = await Promise.all([
    prisma.task.findMany({
      where: { endedAt: null },
      include: {
        user: { select: { name: true } },
        work: { select: { id: true, title: true } },
      },
      orderBy: { startedAt: "asc" },
    }),
    prisma.task.findMany({
      where: {
        endedAt: { not: null },
        startedAt: { gte: startOfDay(todayISO()) },
      },
      include: {
        user: { select: { name: true } },
        work: { select: { id: true, title: true } },
      },
      orderBy: { endedAt: "desc" },
    }),
    prisma.work.count({ where: lateWhere() }),
    loadReport(7),
  ]);

  return (
    <>
      <PageHeader
        title={`Hello, ${name}`}
        intro={
          late
            ? `${late} ${late === 1 ? "work is" : "works are"} past the day they were needed.`
            : "No work is late."
        }
      >
        {late > 0 && (
          <Link href="/works?view=late" className="btn btn-quiet">
            See late works
          </Link>
        )}
      </PageHeader>

      <div className="mb-8 grid items-start gap-6 lg:grid-cols-2">
        <Card title="Working now">
          {working.length === 0 ? (
            <p className="text-sm text-muted">Nobody has an open task.</p>
          ) : (
            <ul className="divide-y divide-line">
              {working.map((task) => (
                <li
                  key={task.id}
                  className="flex items-center justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <span className="font-medium">{task.user.name}</span>
                    <Link
                      href={`/works/${task.work.id}`}
                      className="link block"
                    >
                      {task.work.title}
                    </Link>
                  </div>
                  <span className="text-lg font-semibold">
                    <Timer since={task.startedAt.getTime()} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card
          title="Done today"
          action={
            <Link href={`/tasks?day=${todayISO()}`} className="link text-sm">
              Details
            </Link>
          }
        >
          {todayTasks.length === 0 ? (
            <p className="text-sm text-muted">No finished task today yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {todayTasks.map((task) => (
                <li key={task.id} className="py-3 text-sm first:pt-0 last:pb-0">
                  <div className="flex justify-between gap-4">
                    <span>
                      <span className="font-medium">{task.user.name}</span>
                      <span className="text-muted">
                        {" "}
                        at {formatTime(task.startedAt)}
                      </span>
                    </span>
                    <span className="whitespace-nowrap tabular-nums">
                      {formatHours(task.minutes ?? 0)}, {task.progress}%
                    </span>
                  </div>
                  <Link href={`/works/${task.work.id}`} className="link">
                    {task.work.title}
                  </Link>
                  <p className="line-clamp-2 break-words text-muted">
                    {task.description}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <h2 className="mb-3 text-lg font-semibold">Last 7 days</h2>
      <div className="mb-6">
        <Figures report={week} />
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card
          title="Time per person"
          action={
            <Link href="/reports" className="link text-sm">
              Full report
            </Link>
          }
        >
          <BarList
            rows={week.byPerson}
            empty="No tasks in the last 7 days."
            link={(key) => `/reports?period=week&person=${key}`}
          />
        </Card>
        <OpenWorks works={week.open} />
      </div>
    </>
  );
}
