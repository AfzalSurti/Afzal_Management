"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function openNotification(formData: FormData) {
  const user = await requireUser();
  const item = await prisma.notification.findFirst({
    where: { id: String(formData.get("id")), userId: user.id },
  });
  if (!item) return refresh();

  // Reading one notice about a request clears the others about it too.
  await prisma.notification.updateMany({
    where: {
      userId: user.id,
      readAt: null,
      ...(item.requestId ? { requestId: item.requestId } : { id: item.id }),
    },
    data: { readAt: new Date() },
  });
  if (item.requestId) redirect(`/requests/${item.requestId}`);
  redirect(user.role === "DEVELOPER" ? "/tasks" : "/dashboard");
}

export async function markAllRead() {
  const user = await requireUser();
  await prisma.notification.updateMany({
    where: { userId: user.id, readAt: null },
    data: { readAt: new Date() },
  });
  refresh();
}
