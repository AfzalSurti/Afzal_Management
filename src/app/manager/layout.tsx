import { AppShell, type MenuItem } from "@/components/app-shell";
import { requireRole } from "@/lib/session";

const menu: MenuItem[] = [
  { label: "Dashboard", href: "/manager" },
  { label: "Requests inbox" },
  { label: "Task order" },
  { label: "Users & departments" },
];

export default async function ManagerLayout({
  children,
}: LayoutProps<"/manager">) {
  const user = await requireRole("MANAGER");

  return (
    <AppShell userName={user.name} area="Manager" menu={menu}>
      {children}
    </AppShell>
  );
}
