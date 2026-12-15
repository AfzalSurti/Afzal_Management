"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/lib/form";
import { prisma } from "@/lib/prisma";
import { saveQueueOrder } from "@/lib/requests";
import { requireRole } from "@/lib/session";

export async function saveOrder(
  developerId: string,
  ids: string[],
): Promise<FormState> {
  await requireRole("MANAGER");
  // Anyone can call a server action with any data, so check the shape too.
  const input = z
    .object({
      developerId: z.string().max(50),
      ids: z.array(z.string().max(50)).max(1000),
    })
    .safeParse({ developerId, ids });
  if (!input.success)
    return { error: "Something went wrong. Reload the page." };

  const saved = await saveQueueOrder(developerId, ids);
  refresh();
  if (!saved)
    return { error: "The task list changed. Please check it and try again." };

  // One notice is enough, even when the manager moves ten tasks in a row.
  const text = "The manager changed your task order";
  const unread = await prisma.notification.findFirst({
    where: { userId: developerId, text, readAt: null },
  });
  if (!unread)
    await prisma.notification.create({ data: { userId: developerId, text } });
  return {};
}
