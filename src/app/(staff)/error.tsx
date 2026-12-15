"use client";

export default function StaffError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <div className="card mx-auto mt-10 max-w-md p-8 text-center">
      <h1 className="text-lg font-semibold">This page could not load</h1>
      <p className="mt-2 text-muted">
        Your saved work is safe. Try again, and tell your developer if it keeps
        happening.
      </p>
      <button className="btn btn-primary mt-5" onClick={() => retry()}>
        Try again
      </button>
    </div>
  );
}
