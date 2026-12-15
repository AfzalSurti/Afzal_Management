import type { Metadata } from "next";
import Link from "next/link";
import { PrintButton } from "@/components/print-button";
import { Card, PageHeader } from "@/components/ui";
import { formatDay, formatHours, isoToDay, todayISO } from "@/lib/dates";
import { one } from "@/lib/form";
import { loadReport, PERIODS } from "@/lib/reports";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage({
  searchParams,
}: PageProps<"/reports">) {
  await requireRole("MANAGER");
  const wanted = one((await searchParams).period) ?? "30";
  const period = PERIODS[wanted] ? wanted : "30";
  const report = await loadReport(PERIODS[period].days);

  return (
    <>
      <PageHeader
        title="Reports"
        intro={`${PERIODS[period].label}, up to ${formatDay(isoToDay(todayISO()))}.`}
      >
        <div className="no-print flex flex-wrap gap-2">
          <a href="/reports/export" className="btn btn-quiet">
            Download for Excel
          </a>
          <PrintButton />
        </div>
      </PageHeader>

      <nav aria-label="Period" className="no-print mb-6 flex flex-wrap gap-2">
        {Object.entries(PERIODS).map(([key, { label }]) => (
          <Link
            key={key}
            href={`/reports?period=${key}`}
            aria-current={key === period ? "page" : undefined}
            className={`btn btn-small ${key === period ? "bg-accent-soft text-accent" : "btn-quiet"}`}
          >
            {label}
          </Link>
        ))}
      </nav>

      <dl className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Figure label="Requests received" value={report.received} />
        <Figure label="Requests closed" value={report.closed} />
        <Figure
          label="Average days from approval to finished"
          value={
            report.averageDays === null
              ? "No data"
              : report.averageDays.toFixed(1)
          }
        />
        <Figure
          label="Finished by the deadline"
          value={
            report.withDeadline === 0
              ? "No data"
              : `${report.onTime} of ${report.withDeadline}`
          }
        />
      </dl>

      <div className="grid items-start gap-6 lg:grid-cols-2">
        <Card title="Requests by department">
          <BarList
            rows={report.byDepartment}
            format={String}
            empty="No requests in this period."
          />
        </Card>
        <Card title="Hours by developer">
          <BarList
            rows={report.byDeveloper}
            format={formatHours}
            empty="No work logged."
          />
        </Card>
        <Card title="Hours by task" className="lg:col-span-2">
          <BarList
            rows={report.byTask.slice(0, 15)}
            format={formatHours}
            empty="No work logged."
          />
          {report.byTask.length > 15 && (
            <p className="mt-4 text-sm text-muted">
              Showing the 15 largest of {report.byTask.length} tasks.
            </p>
          )}
        </Card>
      </div>
    </>
  );
}

function Figure({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card flex flex-col justify-between gap-1 p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-3xl font-semibold">{value}</dd>
    </div>
  );
}

// A bar chart where every bar has its name and value written next to it.
function BarList({
  rows,
  format,
  empty,
}: {
  rows: { id?: string; name: string; value: number }[];
  format: (value: number) => string;
  empty: string;
}) {
  if (rows.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  const largest = rows[0].value;
  return (
    <ul className="space-y-3 text-sm">
      {rows.map((row) => (
        <li
          key={row.id ?? row.name}
          title={`${row.name}: ${format(row.value)}`}
        >
          <div className="flex justify-between gap-4">
            <span className="min-w-0 break-words">{row.name}</span>
            <span className="font-medium whitespace-nowrap tabular-nums">
              {format(row.value)}
            </span>
          </div>
          <div
            className="mt-1 h-2 min-w-1 rounded-r bg-accent print:[print-color-adjust:exact]"
            style={{ width: `${(row.value / largest) * 100}%` }}
          />
        </li>
      ))}
    </ul>
  );
}
