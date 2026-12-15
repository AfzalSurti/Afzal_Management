// Three lines getting shorter: a queue of work in order.
export function Logo() {
  return (
    <span className="inline-flex items-center gap-2.5 font-semibold tracking-tight">
      <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden="true">
        <rect width="24" height="24" rx="5" className="fill-accent" />
        <path
          d="M6 7.5h12M6 12h8M6 16.5h4"
          className="stroke-on-accent"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
      Work Requests
    </span>
  );
}
