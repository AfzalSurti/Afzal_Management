import { redirect } from "next/navigation";
import { requireUser } from "@/lib/session";

// Shows nothing itself: it sends each person to the right area.
export default async function DashboardPage() {
  const user = await requireUser();
  redirect(user.role === "MANAGER" ? "/manager" : "/developer");
}
