// Small building blocks used on many screens.
import type { ReactNode } from "react";
import { daysFromToday, deadlineText, formatDay } from "@/lib/dates";

export type Tone = "neutral" | "info" | "warn" | "good" | "bad";

const TONES: Record<Tone, string> = {
  neutral: "bg-sunken text-ink",
  info: "bg-info-soft text-info",
  warn: "bg-warn-soft text-warn",
  good: "bg-good-soft text-good",
  bad: "bg-bad-soft text-bad",
};

export function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

// A bar from 0 to 100 with the number next to it.
export function Progress({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-2">
      <span
        role="progressbar"
        aria-label="Progress"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-sunken"
      >
        <span
          className="block h-full rounded-full bg-accent print:[print-color-adjust:exact]"
          style={{ width: `${value}%` }}
        />
      </span>
      <span className="text-sm tabular-nums">{value}%</span>
    </span>
  );
}

// Shows the date and, while work is open, how much time is left.
export function Deadline({
  date,
  open = true,
}: {
  date: Date;
  open?: boolean;
}) {
  const days = daysFromToday(date);
  const color = days < 0 ? "text-bad" : days <= 2 ? "text-warn" : "text-muted";
  return (
    <span className="whitespace-nowrap">
      {formatDay(date)}
      {open && (
        <span className={`block text-xs ${color}`}>{deadlineText(date)}</span>
      )}
    </span>
  );
}

export function PageHeader({
  title,
  intro,
  children,
}: {
  title: string;
  intro?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {intro && <p className="mt-1 max-w-prose text-muted">{intro}</p>}
      </div>
      {children}
    </div>
  );
}

export function Card({
  title,
  action,
  children,
  className = "",
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card p-5 ${className}`}>
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-semibold">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-line-strong/60 px-6 py-10 text-center">
      <p className="font-medium">{title}</p>
      {children && (
        <div className="mx-auto mt-1 max-w-md text-sm text-muted">
          {children}
        </div>
      )}
    </div>
  );
}

export function Notice({
  tone,
  children,
}: {
  tone: Tone;
  children: ReactNode;
}) {
  return (
    <div className={`rounded-md px-4 py-3 text-sm ${TONES[tone]}`}>
      {children}
    </div>
  );
}

// One label + value pair. Keeps line breaks the writer typed.
export function Detail({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-0.5 break-words whitespace-pre-line">
        {children || "Not given"}
      </dd>
    </div>
  );
}
