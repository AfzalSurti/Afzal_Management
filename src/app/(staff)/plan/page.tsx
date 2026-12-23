import type { Metadata } from "next";
import Link from "next/link";
import { startTask } from "@/app/(staff)/tasks/actions";
import {
  ActionForm,
  SelectField,
  SubmitButton,
  TextArea,
  TextField,
} from "@/components/form";
import { Badge, Card, Empty, PageHeader } from "@/components/ui";
import {
  addDays,
  formatDay,
  formatHours,
  isoToDay,
  todayISO,
} from "@/lib/dates";
import { day as daySchema, one } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { addPlan, decidePlan, deletePlan } from "./actions";

export const metadata: Metadata = { title: "Plan" };

export default async function PlanPage({ searchParams }: PageProps<"/plan">) {
  const user = await requireUser();
  const isManager = user.role === "MANAGER";
  const params = await searchParams;
  const chosen = daySchema.safeParse(one(params.day));
  const iso = chosen.success ? chosen.data : todayISO();
  const personId = isManager ? (one(params.person) ?? "") : user.id;

  const [plans, people, works, openTask] = await Promise.all([
    prisma.plan.findMany({
      where: { day: isoToDay(iso), ...(personId ? { userId: personId } : {}) },
      // The manager's order first. Plans without a number come last.
      orderBy: [
        { position: { sort: "asc", nulls: "last" } },
        { createdAt: "asc" },
      ],
      include: {
        work: {
          select: { id: true, title: true, personName: true, department: true },
        },
        user: { select: { name: true } },
        tasks: { select: { minutes: true, openFor: true } },
      },
    }),
    isManager
      ? prisma.user.findMany({
          where: { role: "DEVELOPER", active: true },
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        })
      : [],
    isManager
      ? []
      : prisma.work.findMany({
          where: { createdById: user.id, finishedAt: null },
          orderBy: { dueDate: "asc" },
          select: { id: true, title: true, personName: true },
        }),
    isManager
      ? null
      : prisma.task.findUnique({
          where: { openFor: user.id },
          select: { planId: true },
        }),
  ]);

  // One group per developer. A developer sees only their own group.
  const groups = [...Map.groupBy(plans, (plan) => plan.user.name)];
  const dayLink = (to: string) =>
    `/plan?${new URLSearchParams({ day: to, ...(isManager && personId ? { person: personId } : {}) })}`;

  const dayPicker = (
    <form key={`${iso}${personId}`} className="flex flex-wrap items-end gap-2">
      <Link
        href={dayLink(addDays(iso, -1))}
        className="btn btn-quiet"
        aria-label="Day before"
      >
        ←
      </Link>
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
        defaultValue={iso}
        className="input mt-0 w-auto"
      />
      <button className="btn btn-quiet">Show</button>
      <Link
        href={dayLink(addDays(iso, 1))}
        className="btn btn-quiet"
        aria-label="Day after"
      >
        →
      </Link>
    </form>
  );

  const list =
    plans.length === 0 ? (
      <Empty title="Nothing planned for this day">
        {isManager
          ? "Plans appear here when a developer adds them."
          : "Add what you want to do with the form. Your manager then puts it in order."}
      </Empty>
    ) : (
      <div className="space-y-6">
        {groups.map(([name, list]) => {
          const given = list.reduce(
            (sum, plan) => sum + (plan.minutes ?? 0),
            0,
          );
          const spent = list.reduce(
            (sum, plan) =>
              sum + plan.tasks.reduce((s, task) => s + (task.minutes ?? 0), 0),
            0,
          );
          return (
            <Card
              key={name}
              title={isManager ? name : formatDay(isoToDay(iso), true)}
              action={
                <span className="text-sm text-muted tabular-nums">
                  Given {formatHours(given)} · Spent {formatHours(spent)}
                </span>
              }
            >
              <ol className="divide-y divide-line">
                {list.map((plan) => {
                  const spentHere = plan.tasks.reduce(
                    (sum, task) => sum + (task.minutes ?? 0),
                    0,
                  );
                  const runningHere = plan.tasks.some((task) => task.openFor);
                  const decided = plan.decidedAt !== null;
                  const over =
                    plan.minutes !== null && spentHere > plan.minutes;
                  return (
                    <li
                      key={plan.id}
                      className="flex gap-4 py-4 first:pt-0 last:pb-0"
                    >
                      <span
                        className={`flex size-10 shrink-0 items-center justify-center rounded-full text-lg font-semibold tabular-nums ${
                          plan.position === null
                            ? "bg-sunken text-muted"
                            : "bg-accent-soft text-accent"
                        }`}
                        title={
                          plan.position === null
                            ? "No order yet"
                            : `Order ${plan.position}`
                        }
                      >
                        {plan.position ?? "–"}
                      </span>
                      <div className="min-w-0 flex-1 space-y-2">
                        <div>
                          <Link
                            href={`/works/${plan.work.id}`}
                            className="font-semibold hover:underline"
                          >
                            {plan.work.title}
                          </Link>
                          <span className="block text-sm text-muted">
                            For {plan.work.personName}, {plan.work.department}
                          </span>
                        </div>
                        <p className="break-words whitespace-pre-line">
                          {plan.description}
                        </p>

                        {/* What the manager decided */}
                        {decided ? (
                          <div className="rounded-md bg-info-soft px-3 py-2 text-sm text-info">
                            <span className="font-medium">Manager: </span>
                            {plan.position === null
                              ? "no order"
                              : `do it as number ${plan.position}`}
                            {plan.minutes !== null &&
                              `, for ${formatHours(plan.minutes)}`}
                            {plan.note && (
                              <span className="mt-1 block whitespace-pre-line text-ink">
                                {plan.note}
                              </span>
                            )}
                          </div>
                        ) : (
                          <Badge tone="warn">Waiting for the manager</Badge>
                        )}

                        <p className="text-sm text-muted tabular-nums">
                          Spent{" "}
                          <span className={over ? "font-medium text-bad" : ""}>
                            {formatHours(spentHere)}
                          </span>
                          {plan.minutes !== null &&
                            ` of ${formatHours(plan.minutes)}`}
                          {runningHere && (
                            <>
                              {" "}
                              <Badge tone="good">Working on it now</Badge>
                            </>
                          )}
                        </p>

                        {isManager ? (
                          <ActionForm
                            action={decidePlan}
                            className="grid grid-cols-2 items-start gap-3 border-t border-line pt-3 sm:grid-cols-[6rem_5rem_5rem_minmax(0,1fr)_auto]"
                          >
                            <input type="hidden" name="id" value={plan.id} />
                            <TextField
                              label="Order"
                              name="position"
                              type="number"
                              min={0}
                              max={99}
                              optional
                              defaultValue={plan.position ?? ""}
                              hint="0 = first"
                            />
                            <TextField
                              label="Hours"
                              name="hours"
                              type="number"
                              min={0}
                              max={24}
                              optional
                              defaultValue={
                                plan.minutes === null
                                  ? ""
                                  : Math.floor(plan.minutes / 60)
                              }
                            />
                            <TextField
                              label="Minutes"
                              name="minutes"
                              type="number"
                              min={0}
                              max={59}
                              optional
                              defaultValue={
                                plan.minutes === null ? "" : plan.minutes % 60
                              }
                            />
                            <TextField
                              label="Note"
                              name="note"
                              maxLength={1000}
                              optional
                              autoComplete="off"
                              defaultValue={plan.note ?? ""}
                            />
                            <div className="self-end pb-1 max-sm:col-span-2">
                              <SubmitButton small>Save</SubmitButton>
                            </div>
                          </ActionForm>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2">
                            {openTask === null ? (
                              <ActionForm action={startTask} className="">
                                <input
                                  type="hidden"
                                  name="planId"
                                  value={plan.id}
                                />
                                <SubmitButton small>Start task</SubmitButton>
                              </ActionForm>
                            ) : (
                              !runningHere && (
                                <span className="text-sm text-muted">
                                  End your{" "}
                                  <Link href="/tasks" className="link">
                                    open task
                                  </Link>{" "}
                                  to start this one.
                                </span>
                              )
                            )}
                            {runningHere && (
                              <Link
                                href="/tasks"
                                className="btn btn-small btn-quiet"
                              >
                                Go to the open task
                              </Link>
                            )}
                            <ActionForm action={deletePlan} className="">
                              <input type="hidden" name="id" value={plan.id} />
                              <SubmitButton
                                small
                                look="quiet"
                                confirm="Remove this plan? Time already worked stays."
                              >
                                Remove
                              </SubmitButton>
                            </ActionForm>
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </Card>
          );
        })}
      </div>
    );

  return (
    <>
      <PageHeader
        title="Plan"
        intro={
          isManager
            ? "What each developer wants to do. Give each one an order (0 = first) and the time it may take."
            : "Plan your day. Your manager puts it in order and says how long each may take."
        }
      >
        {dayPicker}
      </PageHeader>
      {isManager ? (
        list
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <Card title="Plan a task">
            {works.length === 0 ? (
              <p className="text-muted">
                First{" "}
                <Link href="/works" className="link">
                  add a work
                </Link>
                .
              </p>
            ) : (
              <ActionForm action={addPlan} resetOnSuccess className="space-y-4">
                <TextField
                  label="Day"
                  name="day"
                  type="date"
                  defaultValue={iso}
                />
                <SelectField
                  label="Which work?"
                  name="workId"
                  placeholder="Choose a work"
                  options={works.map((work) => ({
                    value: work.id,
                    label: `${work.title} (${work.personName})`,
                  }))}
                />
                <TextArea
                  label="What will you do?"
                  name="description"
                  rows={3}
                  maxLength={1000}
                />
                <SubmitButton>Add to plan</SubmitButton>
              </ActionForm>
            )}
          </Card>
          <div className="min-w-0">{list}</div>
        </div>
      )}
    </>
  );
}
