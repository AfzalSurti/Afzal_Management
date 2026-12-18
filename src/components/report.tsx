import Link from "next/link";
import { Card, Deadline, Progress } from "@/components/ui";
import { formatDay, formatHours, isoToDay } from "@/lib/dates";
import type { loadReport } from "@/lib/reports";

type Report = Awaited<ReturnType<typeof loadReport>>;

export function Figures({ report }: { report: Report }) {
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Figure label="Time worked" value={formatHours(report.minutes)} />
      <Figure label="Tasks done" value={report.taskCount} />
      <Figure label="Works added" value={report.added} />
      <Figure
        label="Works finished"
        value={report.finished}
        note={report.finished ? `${report.onTime} on time` : undefined}
      />
    </dl>
  );
}

function Figure({
  label,
  value,
  note,
}: {
  label: string;
  value: string | number;
  note?: string;
}) {
  return (
    <div className="card flex flex-col justify-between gap-1 p-4">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="text-3xl font-semibold">
        {value}
        {note && (
          <span className="block text-sm font-normal text-muted">{note}</span>
        )}
      </dd>
    </div>
  );
}

// A bar chart where every bar has its name and value written next to it.
export function BarList({
  rows,
  empty,
  link,
  limit = 12,
}: {
  rows: { key: string; name: string; value: number }[];
  empty: string;
  link?: (key: string) => string;
  limit?: number;
}) {
  if (rows.length === 0) return <p className="text-sm text-muted">{empty}</p>;
  const largest = Math.max(...rows.map((row) => row.value), 1);
  return (
    <>
      <ul className="space-y-3 text-sm">
        {rows.slice(0, limit).map((row) => (
          <li key={row.key} title={`${row.name}: ${formatHours(row.value)}`}>
            <div className="flex justify-between gap-4">
              {link ? (
                <Link href={link(row.key)} className="link min-w-0 break-words">
                  {row.name}
                </Link>
              ) : (
                <span className="min-w-0 break-words">{row.name}</span>
              )}
              <span className="font-medium whitespace-nowrap tabular-nums">
                {formatHours(row.value)}
              </span>
            </div>
            <div
              className="mt-1 h-2 min-w-1 rounded-r bg-accent print:[print-color-adjust:exact]"
              style={{ width: `${(row.value / largest) * 100}%` }}
            />
          </li>
        ))}
      </ul>
      {rows.length > limit && (
        <p className="mt-4 text-sm text-muted">
          The {limit} largest of {rows.length}.
        </p>
      )}
    </>
  );
}

export function OpenWorks({ works }: { works: Report["open"] }) {
  return (
    <Card title="Open works">
      {works.length === 0 ? (
        <p className="text-sm text-muted">Every work is finished.</p>
      ) : (
        <ul className="divide-y divide-line">
          {works.map((work) => (
            <li
              key={work.id}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 text-sm first:pt-0 last:pb-0"
            >
              <div className="min-w-0">
                <Link href={`/works/${work.id}`} className="link">
                  {work.title}
                </Link>
                <span className="block text-muted">{work.personName}</span>
              </div>
              <div className="flex items-center gap-4">
                <Progress value={work.progress} />
                <Deadline date={work.dueDate} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export const dayName = (iso: string) => formatDay(isoToDay(iso), true);
