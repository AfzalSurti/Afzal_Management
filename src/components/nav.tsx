"use client"; // needs the current address to mark the open page

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

export type MenuItem = { label: string; href: string; count?: number };

// children = what stands below the menu (the person and "Log out").
export function Nav({
  items,
  children,
}: {
  items: MenuItem[];
  children: ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false); // only matters on phones

  // Get fresh counts when the person comes back to this tab.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);

  const news = items.some((item) => item.count);

  return (
    <nav aria-label="Main menu" className="flex flex-1 flex-col">
      <button
        type="button"
        className="btn btn-quiet absolute top-3 right-4 md:hidden"
        aria-expanded={open}
        aria-controls="main-menu"
        onClick={() => setOpen(!open)}
      >
        {open ? "Close" : "Menu"}
        {news && !open && (
          <span className="size-2 rounded-full bg-accent">
            <span className="sr-only">(something is new)</span>
          </span>
        )}
      </button>
      <div
        id="main-menu"
        className={`flex-1 flex-col gap-4 max-md:pt-4 md:flex ${open ? "flex" : "hidden"}`}
      >
        <ul className="space-y-0.5">
          {items.map((item) => {
            const current =
              path === item.href || path.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-10 items-center justify-between rounded-md px-3 text-sm ${
                    current
                      ? "bg-accent-soft font-semibold text-accent"
                      : "hover:bg-sunken"
                  }`}
                >
                  {item.label}
                  {Boolean(item.count) && (
                    <span className="rounded bg-accent px-1.5 text-xs font-semibold text-on-accent tabular-nums">
                      {item.count}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
        {children}
      </div>
    </nav>
  );
}
