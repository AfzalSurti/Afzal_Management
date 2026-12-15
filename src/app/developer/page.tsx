import type { Metadata } from "next";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Developer dashboard" };

export default async function DeveloperPage() {
  // The layout checks too, but Next.js does not re-run a layout on every
  // click. The page must always do its own check.
  const user = await requireRole("DEVELOPER");

  return (
    <>
      <h1 className="text-2xl font-semibold">Welcome, {user.name}</h1>
      <p className="mt-2 opacity-75">Your approved tasks will appear here.</p>
    </>
  );
}
