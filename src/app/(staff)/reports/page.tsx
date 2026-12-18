import type { Metadata } from "next";
import Link from "next/link";
import { PrintButton } from "@/components/print-button";
import { BarList, dayName, Figures, OpenWorks } from "@/components/report";
import { Card, PageHeader } from "@/components/ui";
import { one } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { loadReport, PERIODS } from "@/lib/reports";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage({
  searchParams,
}: PageProps<"/reports">) {
  const user = await requireUser();
  const isManager = user.role === "MANAGER";
  const params = await searchParams;
  const wanted = one(params.period) ?? "month";
  const period = Object.hasOwn(PERIODS, wanted) ? wanted : "month";

  // A developer always sees only their own report.
  const people = isManager
    ? await prisma.user.findMany({
        where: { role: "DEVELOPER" },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      })
    : [];
  const asked = one(params.person) ?? "";
  const personId = isManager
    ? people.some((person) => person.id === asked)
      ? asked
      : ""
    : user.id;
  const report = await loadReport(PERIODS[period].days, personId || undefined);
  const address = (changes: Record<string, string>) =>
    `?${new URLSearchParams({ period, ...(isManager && personId ? { person: personId } : {}), ...changes })}`;
  const personName = people.find((person) => person.id === personId)?.name;

  return (
    <>
      <PageHeader
        title={
          isManager
            ? personName
              ? `Report: ${personName}`
              : "Team report"
            : "My report"
        }
        intro={PERIODS[period].label}
      >
        <div className="no-print flex flex-wrap gap-2">
          <a href={`/reports/export${address({})}`} className="btn btn-quiet">
            Download for Excel
          </a>
          <PrintButton />
        </div>
      </PageHeader>

      <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Period" className="flex flex-wrap gap-2">
          {Object.entries(PERIODS).map(([key, { label }]) => (
            <Link
              key={key}
              href={address({ period: key })}
              aria-current={key === period ? "page" : undefined}
              className={`btn btn-small ${key === period ? "bg-accent-soft text-accent" : "btn-quiet"}`}
            >
              {label}
            </Link>
          ))}
        </nav>
        {isManager && (
          <form key={personId} className="flex items-end gap-2">
            <input type="hidden" name="period" value={period} />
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
            <button className="btn btn-quiet">Show</button>
          </form>
        )}
      </div>

      <div className="mb-8">
        <Figures report={report} />
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        {isManager && !personId && (
          <Card title="Time per person">
            <BarList
              rows={report.byPerson}
              empty="No tasks in this time."
              link={(key) => address({ person: key })}
            />
          </Card>
        )}
        <Card title="Time per work">
          <BarList
            rows={report.byWork}
            empty="No tasks in this time."
            link={(key) => `/works/${key}`}
          />
        </Card>
        <Card title="Time per department">
          <BarList rows={report.byDepartment} empty="No tasks in this time." />
        </Card>
        <Card title="Time per day">
          <BarList
            rows={report.byDay.map((row) => ({
              ...row,
              name: dayName(row.key),
            }))}
            empty="No tasks in this time."
            link={(key) =>
              `/tasks?${new URLSearchParams({ day: key, ...(isManager && personId ? { person: personId } : {}) })}`
            }
            limit={14}
          />
        </Card>
        <div className="lg:col-span-2">
          <OpenWorks works={report.open} />
        </div>
      </div>
    </>
  );
}
