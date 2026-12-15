import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/auth";
import type { Role } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

// Who is logged in? Returns null if nobody is.
// We ask the database every time, so switching a user off works at once.
// cache() means: several calls during one page load make only one query.
export const getCurrentUser = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) return null;

  return prisma.user.findFirst({
    where: { id: session.user.id, active: true },
    select: { id: true, name: true, email: true, role: true }, // never the password
  });
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

// Call this at the top of EVERY protected page and server action.
export async function requireRole(role: Role) {
  const user = await requireUser();
  if (user.role !== role) redirect("/dashboard"); // sends them to their own area
  return user;
}
