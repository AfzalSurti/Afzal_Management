import type { Metadata } from "next";
import { CurrentTask } from "@/components/current-task";
import { TaskItem } from "@/components/task-item";
import { Card, Empty, PageHeader } from "@/components/ui";
import {
  addDays,
  formatDay,
  formatHours,
  isoToDay,
  momentToISO,
  startOfDay,
  todayISO,
} from "@/lib/dates";
import { day as daySchema, one } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { tasksFor } from "@/lib/works";

export const metadata: Metadata = { title: "Tasks" };

export default async function TasksPage({ searchParams }: PageProps<"/tasks">) {
  const user = await requireUser();
  const isManager = user.role === "MANAGER";
  const params = await searchParams;
  const chosen = daySchema.safeParse(one(params.day));
  const personId = isManager ? (one(params.person) ?? "") : "";

  // One chosen day, or else the last 14 days.
  const from = chosen.success ? chosen.data : addDays(todayISO(), -13);
  const to = chosen.success ? chosen.data : todayISO();

  const [tasks, people] = await Promise.all([
    prisma.task.findMany({
      where: {
        ...tasksFor(user),
        ...(personId ? { userId: personId } : {}),
        // A developer's open task is already shown in the box above.
        ...(isManager ? {} : { endedAt: { not: null } }),
        startedAt: { gte: startOfDay(from), lt: startOfDay(addDays(to, 1)) },
      },
      orderBy: { startedAt: "desc" },
      include: { user: { select: { name: true } }, work: true },
    }),
    isManager
      ? prisma.user.findMany({
          where: { role: "DEVELOPER" },
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        })
      : [],
  ]);
  const days = [...Map.groupBy(tasks, (task) => momentToISO(task.startedAt))];

  return (
    <>
      <PageHeader
        title="Tasks"
        intro={
          isManager
            ? "What each person did, day by day."
            : "Choose a work and start. When you stop, end the task and write what you did."
        }
      />
      {!isManager && (
        <div className="mb-8">
          <CurrentTask userId={user.id} />
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-lg font-semibold">
          {chosen.success ? formatDay(isoToDay(from), true) : "Last 14 days"}
        </h2>
        <form
          key={`${personId}${from}`}
          className="flex flex-wrap items-end gap-2"
        >
          {isManager && (
            <select
              name="person"
              aria-label="Person"
              defaultValue={personId}
              className="input mt-0 w-auto"
            >
              <option value="">Everyone</option>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name}
                </option>
              ))}
            </select>
          )}
          <input
            type="date"
            name="day"
            aria-label="Day"
            max={todayISO()}
            defaultValue={chosen.success ? from : ""}
            className="input mt-0 w-auto"
          />
          <button className="btn btn-quiet">Show</button>
        </form>
      </div>

      {days.length === 0 ? (
        <Empty title="No finished tasks">
          {isManager
            ? "Tasks appear here as soon as someone starts one."
            : "A task appears here after you end it."}
        </Empty>
      ) : (
        <div className="space-y-6">
          {days.map(([iso, list]) => (
            <Card
              key={iso}
              title={formatDay(isoToDay(iso), true)}
              action={
                <span className="font-semibold tabular-nums">
                  {formatHours(
                    list.reduce((sum, task) => sum + (task.minutes ?? 0), 0),
                  )}
                </span>
              }
            >
              <ul className="divide-y divide-line">
                {list.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    canEdit={task.userId === user.id}
                    showPerson={isManager}
                  />
                ))}
              </ul>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
