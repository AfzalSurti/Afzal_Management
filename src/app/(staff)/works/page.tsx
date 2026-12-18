import type { Metadata } from "next";
import Link from "next/link";
import { Card, Deadline, Empty, PageHeader, Progress } from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import { formatDay, formatHours, isoToDay, momentToISO } from "@/lib/dates";
import { one } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { lateWhere, minutesByWork, worksFor } from "@/lib/works";
import { addWork } from "./actions";
import { WorkForm } from "./work-form";

export const metadata: Metadata = { title: "Works" };

const VIEWS: Record<
  string,
  { label: string; where: () => Prisma.WorkWhereInput }
> = {
  open: { label: "Open", where: () => ({ finishedAt: null }) },
  late: { label: "Late", where: lateWhere },
  finished: { label: "Finished", where: () => ({ finishedAt: { not: null } }) },
  all: { label: "All", where: () => ({}) },
};

export default async function WorksPage({ searchParams }: PageProps<"/works">) {
  const user = await requireUser();
  const isManager = user.role === "MANAGER";
  const params = await searchParams;
  const wanted = one(params.view) ?? "open";
  const view = Object.hasOwn(VIEWS, wanted) ? wanted : "open";
  const q = (one(params.q) ?? "").trim().slice(0, 100);
  const contains = { contains: q, mode: "insensitive" } as const;

  const [works, departments] = await Promise.all([
    prisma.work.findMany({
      where: {
        AND: [
          worksFor(user),
          VIEWS[view].where(),
          q
            ? {
                OR: [
                  { title: contains },
                  { personName: contains },
                  { department: contains },
                  { mobile: contains },
                ],
              }
            : {},
        ],
      },
      include: { createdBy: { select: { name: true } } },
      orderBy:
        view === "open" || view === "late"
          ? { dueDate: "asc" }
          : { createdAt: "desc" },
      take: 300,
    }),
    prisma.department.findMany({ orderBy: { name: "asc" } }),
  ]);
  const minutes = await minutesByWork(works.map((work) => work.id));

  const list = (
    <div className="min-w-0">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <nav aria-label="Filter" className="flex flex-wrap gap-2">
          {Object.entries(VIEWS).map(([key, { label }]) => (
            <Link
              key={key}
              href={`/works?${new URLSearchParams({ view: key, ...(q ? { q } : {}) })}`}
              aria-current={key === view ? "page" : undefined}
              className={`btn btn-small ${key === view ? "bg-accent-soft text-accent" : "btn-quiet"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        <form key={q} className="flex items-end gap-2">
          <input type="hidden" name="view" value={view} />
          <input
            name="q"
            type="search"
            aria-label="Search works"
            placeholder="Work, person, mobile…"
            defaultValue={q}
            className="input mt-0"
          />
          <button className="btn btn-quiet">Search</button>
        </form>
      </div>

      {works.length === 0 ? (
        <Empty title={q ? "Nothing found" : "No works here"}>
          {q
            ? "Try another word."
            : isManager
              ? "Works appear here when a developer adds them."
              : "Add a work with the form."}
        </Empty>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Work</th>
                <th>For</th>
                <th>Needed by</th>
                <th>Progress</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {works.map((work) => (
                <tr key={work.id}>
                  <td>
                    <Link href={`/works/${work.id}`} className="link">
                      {work.title}
                    </Link>
                    <span className="block text-xs text-muted">
                      Added {formatDay(isoToDay(momentToISO(work.createdAt)))}
                      {isManager && ` by ${work.createdBy.name}`}
                    </span>
                  </td>
                  <td>
                    {work.personName}
                    <span className="block text-xs text-muted">
                      {work.department}
                    </span>
                  </td>
                  <td>
                    <Deadline date={work.dueDate} open={!work.finishedAt} />
                  </td>
                  <td>
                    <Progress value={work.progress} />
                  </td>
                  <td className="whitespace-nowrap tabular-nums">
                    {formatHours(minutes.get(work.id) ?? 0)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <>
      <PageHeader
        title="Works"
        intro={
          isManager
            ? "Everything the team was asked to do."
            : "Everything people asked you to do."
        }
      />
      {isManager ? (
        list
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <Card title="Add a work">
            <WorkForm
              action={addWork}
              departments={departments.map((d) => d.name)}
            />
          </Card>
          {list}
        </div>
      )}
    </>
  );
}
