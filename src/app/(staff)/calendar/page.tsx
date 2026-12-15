import type { Metadata } from "next";
import Link from "next/link";
import {
  ActionForm,
  SelectField,
  SubmitButton,
  TextArea,
  TextField,
} from "@/components/form";
import { Card, PageHeader } from "@/components/ui";
import {
  addDays,
  dayToISO,
  formatDay,
  formatHours,
  formatMonth,
  isoToDay,
  monthDays,
  shiftMonth,
  todayISO,
} from "@/lib/dates";
import { day as daySchema, one } from "@/lib/form";
import { QUEUE_STATUSES } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { deleteLog, saveLog } from "./actions";

export const metadata: Metadata = { title: "Work calendar" };

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// One page for both roles. Developers see and write their own work.
// Managers read everyone's work and can pick one developer.
export default async function CalendarPage({
  searchParams,
}: PageProps<"/calendar">) {
  const user = await requireUser();
  const isManager = user.role === "MANAGER";
  const params = await searchParams;
  const today = todayISO();

  // The address decides what we show: ?day=2026-12-15&month=2026-12
  const validDay = daySchema.safeParse(one(params.day));
  const selected = validDay.success ? validDay.data : today;
  const monthParam = one(params.month) ?? "";
  const month = daySchema.safeParse(`${monthParam}-01`).success
    ? monthParam
    : selected.slice(0, 7);
  const developerId = isManager ? (one(params.developer) ?? "") : user.id;
  const days = monthDays(month);

  const [logs, dayLogs, tasks, developers] = await Promise.all([
    prisma.dailyLog.findMany({
      where: {
        ...(developerId ? { userId: developerId } : {}),
        date: { gte: isoToDay(days[0]), lte: isoToDay(days[days.length - 1]) },
      },
      select: {
        id: true,
        date: true,
        minutes: true,
        request: { select: { title: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.dailyLog.findMany({
      where: {
        ...(developerId ? { userId: developerId } : {}),
        date: isoToDay(selected),
      },
      include: {
        request: { select: { id: true, title: true } },
        user: { select: { name: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    isManager
      ? []
      : prisma.workRequest.findMany({
          where: {
            assignedToId: user.id,
            status: { in: [...QUEUE_STATUSES, "COMPLETED", "CLOSED"] },
          },
          orderBy: [
            { position: { sort: "asc", nulls: "last" } },
            { completedAt: "desc" },
          ],
          select: { id: true, title: true },
          take: 100,
        }),
    isManager
      ? prisma.user.findMany({
          where: { role: "DEVELOPER" },
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        })
      : [],
  ]);

  const byDay = Map.groupBy(logs, (log) => dayToISO(log.date));
  const monthMinutes = logs
    .filter((log) => dayToISO(log.date).startsWith(month))
    .reduce((sum, log) => sum + log.minutes, 0);
  const address = (changes: Record<string, string>) =>
    `/calendar?${new URLSearchParams({
      month,
      day: selected,
      ...(isManager && developerId ? { developer: developerId } : {}),
      ...changes,
    })}`;

  const canWrite =
    !isManager && selected <= today && selected >= addDays(today, -7);
  const taskOptions = tasks.map((task) => ({
    value: task.id,
    label: task.title,
  }));
  const wantedTask = one(params.task);

  return (
    <>
      <PageHeader
        title={isManager ? "Work calendar" : "Daily log"}
        intro={
          isManager
            ? "What each developer worked on, day by day."
            : "Write down what you did each day. You can change entries up to 7 days back."
        }
      >
        {isManager && (
          <form key={developerId} className="flex items-end gap-2">
            <input type="hidden" name="month" value={month} />
            <input type="hidden" name="day" value={selected} />
            <label className="text-sm font-medium">
              Developer
              <select
                name="developer"
                defaultValue={developerId}
                className="input"
              >
                <option value="">Everyone</option>
                {developers.map((developer) => (
                  <option key={developer.id} value={developer.id}>
                    {developer.name}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn btn-quiet">Show</button>
          </form>
        )}
      </PageHeader>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_23rem]">
        <section aria-label="Month" className="card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
            <h2 className="font-semibold">
              {formatMonth(month)}
              <span className="ml-2 font-normal text-muted">
                {formatHours(monthMinutes)}
              </span>
            </h2>
            <div className="flex gap-2">
              <Link
                href={address({ month: shiftMonth(month, -1) })}
                className="btn btn-quiet btn-small"
              >
                Previous
              </Link>
              <Link
                href={address({ month: today.slice(0, 7), day: today })}
                className="btn btn-quiet btn-small"
              >
                Today
              </Link>
              <Link
                href={address({ month: shiftMonth(month, 1) })}
                className="btn btn-quiet btn-small"
              >
                Next
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-7 border-t border-line text-center text-xs text-muted">
            {WEEKDAYS.map((name) => (
              <div key={name} className="py-2">
                {name}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-px border-t border-line bg-line">
            {days.map((iso) => {
              const entries = byDay.get(iso) ?? [];
              const minutes = entries.reduce(
                (sum, log) => sum + log.minutes,
                0,
              );
              const titles = [
                ...new Set(entries.map((log) => log.request.title)),
              ];
              return (
                <Link
                  key={iso}
                  href={address({ day: iso })}
                  scroll={false}
                  aria-current={iso === selected ? "date" : undefined}
                  aria-label={`${formatDay(isoToDay(iso))}, ${minutes ? formatHours(minutes) : "no work"} logged`}
                  className={`min-h-16 p-1.5 text-xs focus-visible:-outline-offset-2 sm:min-h-24 sm:p-2 ${
                    iso === selected
                      ? "bg-accent-soft outline-2 -outline-offset-2 outline-accent"
                      : "bg-surface hover:bg-sunken"
                  }`}
                >
                  <span className="flex flex-wrap items-center justify-between gap-x-1">
                    <span
                      className={
                        iso === today
                          ? "rounded bg-accent px-1.5 font-semibold text-on-accent"
                          : iso.startsWith(month)
                            ? "px-0.5"
                            : "px-0.5 text-muted"
                      }
                    >
                      {Number(iso.slice(8))}
                    </span>
                    {minutes > 0 && (
                      <span className="font-semibold tabular-nums">
                        {formatHours(minutes)}
                      </span>
                    )}
                  </span>
                  <span className="mt-1 hidden space-y-0.5 sm:block">
                    {titles.slice(0, 2).map((title) => (
                      <span key={title} className="block truncate text-muted">
                        {title}
                      </span>
                    ))}
                    {titles.length > 2 && (
                      <span className="block text-muted">
                        +{titles.length - 2} more
                      </span>
                    )}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        <div id="log" className="scroll-mt-4 space-y-6">
          <Card title={formatDay(isoToDay(selected), true)}>
            {dayLogs.length === 0 ? (
              <p className="text-sm text-muted">No work logged on this day.</p>
            ) : (
              <ul className="divide-y divide-line">
                {dayLogs.map((log) => (
                  <li key={log.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="flex items-baseline justify-between gap-3">
                      <Link
                        href={`/requests/${log.request.id}`}
                        className="link text-sm"
                      >
                        {log.request.title}
                      </Link>
                      <span className="text-sm font-medium whitespace-nowrap tabular-nums">
                        {formatHours(log.minutes)}
                      </span>
                    </p>
                    {isManager && (
                      <p className="text-xs text-muted">{log.user.name}</p>
                    )}
                    <p className="mt-1 text-sm break-words whitespace-pre-line">
                      {log.description}
                    </p>
                    {canWrite && (
                      <div className="mt-2 flex flex-wrap items-start gap-3 text-sm">
                        <details className="grow">
                          <summary className="w-fit text-accent">
                            Change
                          </summary>
                          <div className="mt-3">
                            <LogForm
                              date={selected}
                              tasks={
                                taskOptions.some(
                                  (task) => task.value === log.request.id,
                                )
                                  ? taskOptions
                                  : [
                                      {
                                        value: log.request.id,
                                        label: log.request.title,
                                      },
                                      ...taskOptions,
                                    ]
                              }
                              log={{ ...log, requestId: log.request.id }}
                            />
                          </div>
                        </details>
                        <ActionForm action={deleteLog} className="">
                          <input type="hidden" name="id" value={log.id} />
                          <SubmitButton
                            small
                            look="danger"
                            confirm="Delete this entry?"
                          >
                            Delete
                          </SubmitButton>
                        </ActionForm>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {canWrite &&
            (taskOptions.length > 0 ? (
              <Card title="Add work">
                {/* A new key gives a fresh form when another day is chosen. */}
                <LogForm
                  key={`${selected}-${wantedTask}`}
                  date={selected}
                  tasks={taskOptions}
                  taskId={wantedTask}
                />
              </Card>
            ) : (
              <p className="text-sm text-muted">
                You can log work after the manager gives you a task.
              </p>
            ))}
        </div>
      </div>
    </>
  );
}

function LogForm({
  date,
  tasks,
  taskId,
  log,
}: {
  date: string;
  tasks: { value: string; label: string }[];
  taskId?: string;
  log?: { id: string; requestId: string; minutes: number; description: string };
}) {
  return (
    <ActionForm action={saveLog} resetOnSuccess={!log} className="space-y-4">
      <input type="hidden" name="date" value={date} />
      {log && <input type="hidden" name="id" value={log.id} />}
      <SelectField
        label="Task"
        name="requestId"
        options={tasks}
        defaultValue={log?.requestId ?? taskId ?? tasks[0]?.value}
      />
      <TextField
        label="Hours"
        name="hours"
        type="number"
        min={0.25}
        max={24}
        step={0.25}
        hint="Example: 1.5 is one and a half hours."
        defaultValue={log ? log.minutes / 60 : ""}
      />
      <TextArea
        label="What did you do?"
        name="description"
        rows={3}
        maxLength={3000}
        defaultValue={log?.description}
      />
      <SubmitButton>{log ? "Save changes" : "Add work"}</SubmitButton>
    </ActionForm>
  );
}
