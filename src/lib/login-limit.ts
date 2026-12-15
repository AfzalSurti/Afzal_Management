import "server-only";

// Slows down password guessing: after 5 wrong tries, wait 15 minutes.
// Kept in memory, so it resets when the app restarts.
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

const failures = new Map<string, { count: number; resetAt: number }>();

export function isBlocked(key: string) {
  const entry = failures.get(key);
  if (!entry) return false;
  if (entry.resetAt < Date.now()) {
    failures.delete(key);
    return false;
  }
  return entry.count >= MAX_FAILURES;
}

export function recordFailure(key: string) {
  const now = Date.now();
  // Remove old entries so the list cannot grow forever.
  for (const [k, entry] of failures)
    if (entry.resetAt < now) failures.delete(k);

  const entry = failures.get(key);
  if (entry) entry.count += 1;
  else failures.set(key, { count: 1, resetAt: now + WINDOW_MS });
}

export function clearFailures(key: string) {
  failures.delete(key);
}
