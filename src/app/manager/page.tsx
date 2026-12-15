import type { Metadata } from "next";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Manager dashboard" };

export default async function ManagerPage() {
  // The layout checks too, but Next.js does not re-run a layout on every
  // click. The page must always do its own check.
  const user = await requireRole("MANAGER");

  return (
    <>
      <h1 className="text-2xl font-semibold">Welcome, {user.name}</h1>
      <p className="mt-2 opacity-75">
        New requests to review will appear here.
      </p>
    </>
  );
}
