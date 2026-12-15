import Link from "next/link";
import { logout } from "@/app/login/actions";
import { Logo } from "@/components/logo";
import { Nav, type MenuItem } from "@/components/nav";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

// "(staff)" is in brackets, so it groups pages without changing their address.
// Everything inside this folder gets this frame and needs a login.
export default async function StaffLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const isManager = user.role === "MANAGER";

  const [unread, toReview, toVerify] = await Promise.all([
    prisma.notification.count({ where: { userId: user.id, readAt: null } }),
    isManager
      ? prisma.workRequest.count({ where: { status: "SUBMITTED" } })
      : 0,
    isManager
      ? prisma.workRequest.count({ where: { status: "COMPLETED" } })
      : 0,
  ]);

  const menu: MenuItem[] = isManager
    ? [
        { label: "Dashboard", href: "/dashboard" },
        { label: "Requests", href: "/requests", count: toReview + toVerify },
        { label: "Task order", href: "/order" },
        { label: "Request links", href: "/links" },
        { label: "Work calendar", href: "/calendar" },
        { label: "Reports", href: "/reports" },
        { label: "People", href: "/people" },
      ]
    : [
        { label: "Dashboard", href: "/dashboard" },
        { label: "My tasks", href: "/tasks" },
        { label: "Daily log", href: "/calendar" },
        { label: "My contributions", href: "/contributions" },
        { label: "Request links", href: "/links" },
      ];
  menu.push({ label: "Notifications", href: "/notifications", count: unread });

  return (
    <div className="flex flex-1 flex-col md:flex-row">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-10 focus:bg-surface focus:p-3"
      >
        Skip to content
      </a>
      <div className="no-print relative flex flex-col border-line bg-surface p-4 max-md:border-b md:sticky md:top-0 md:h-dvh md:w-60 md:shrink-0 md:overflow-y-auto md:border-r">
        <div className="flex min-h-8 items-center md:px-3 md:pt-1 md:pb-6">
          <Link href="/dashboard">
            <Logo />
          </Link>
        </div>
        <Nav items={menu}>
          <div className="flex items-center justify-between gap-3 border-t border-line pt-4 md:mt-auto md:px-3">
            <Link href="/account" className="min-w-0 text-sm hover:underline">
              <span className="block truncate font-medium">{user.name}</span>
              <span className="text-muted">
                {isManager ? "Manager" : "Developer"}
              </span>
            </Link>
            <form action={logout}>
              <button className="btn btn-quiet btn-small">Log out</button>
            </form>
          </div>
        </Nav>
      </div>
      <main id="content" className="min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
