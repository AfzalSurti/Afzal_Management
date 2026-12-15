import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "@/app/login/actions";

// A menu item without "href" is a page we have not built yet.
export type MenuItem = { label: string; href?: string };

type Props = {
  userName: string;
  area: string;
  menu: MenuItem[];
  children: ReactNode;
};

// The frame around every logged-in page: top bar, menu, then the page itself.
export function AppShell({ userName, area, menu, children }: Props) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-400/40 px-6 py-3">
        <p className="font-semibold">
          Work Requests <span className="font-normal opacity-70">· {area}</span>
        </p>
        <form action={logout} className="flex items-center gap-4 text-sm">
          <span>{userName}</span>
          <button className="rounded-md border border-gray-500/60 px-3 py-1 hover:bg-gray-500/10">
            Log out
          </button>
        </form>
      </header>

      <div className="flex flex-1 flex-col sm:flex-row">
        <nav
          aria-label="Main menu"
          className="border-b border-gray-400/40 p-4 sm:w-56 sm:border-r sm:border-b-0"
        >
          <ul className="space-y-1 text-sm">
            {menu.map((item) => (
              <li key={item.label}>
                {item.href ? (
                  <Link
                    href={item.href}
                    className="block rounded-md px-3 py-2 font-medium hover:bg-gray-500/10"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span className="flex justify-between px-3 py-2 opacity-60">
                    {item.label} <span className="text-xs">Soon</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </nav>
        <main className="flex-1 p-6">{children}</main>
      </div>
    </div>
  );
}
