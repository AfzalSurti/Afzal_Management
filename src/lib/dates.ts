// Two kinds of time in this app:
//  - a DAY ("2026-12-15"): the day a work is needed. Stored as midnight UTC.
//  - a MOMENT (date + clock time): when a task started or ended.
// "Today" must mean today in India, even though the server clock uses UTC.
const TIME_ZONE = "Asia/Kolkata";

export function todayISO() {
  // The "en-CA" format happens to be YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(
    new Date(),
  );
}

export const isoToDay = (iso: string) => new Date(`${iso}T00:00:00Z`);
export const dayToISO = (day: Date) => day.toISOString().slice(0, 10);

export function addDays(iso: string, days: number) {
  const day = isoToDay(iso);
  day.setUTCDate(day.getUTCDate() + days);
  return dayToISO(day);
}

// Negative = in the past.
export function daysFromToday(day: Date) {
  return Math.round(
    (day.getTime() - isoToDay(todayISO()).getTime()) / 86_400_000,
  );
}

export function formatDay(day: Date, withWeekday = false) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: withWeekday ? "long" : undefined,
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(day);
}

export function formatMoment(moment: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(moment);
}

export function formatTime(moment: Date) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(moment);
}

// The moment a day starts in India (UTC+5:30, no summer time).
export const startOfDay = (iso: string) => new Date(`${iso}T00:00:00+05:30`);

export function startOfWeek(iso: string) {
  return addDays(iso, -((isoToDay(iso).getUTCDay() + 6) % 7));
}

export function formatHours(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest}m`;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

export function deadlineText(day: Date) {
  const days = daysFromToday(day);
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days > 1) return `${days} days left`;
  return `${-days} ${days === -1 ? "day" : "days"} late`;
}

// Which day was it in India at this moment?
export const momentToISO = (moment: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(moment);
