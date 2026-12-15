import { AppShell, type MenuItem } from "@/components/app-shell";
import { requireRole } from "@/lib/session";

const menu: MenuItem[] = [
  { label: "Dashboard", href: "/developer" },
  { label: "Create link" },
  { label: "My links" },
  { label: "My tasks" },
];

export default async function DeveloperLayout({
  children,
}: LayoutProps<"/developer">) {
  const user = await requireRole("DEVELOPER");

  return (
    <AppShell userName={user.name} area="Developer" menu={menu}>
      {children}
    </AppShell>
  );
}
