import "server-only";
import { after } from "next/server";
import { sendEmail } from "@/lib/email";
import { refNo } from "@/lib/labels";
import { prisma } from "@/lib/prisma";

export async function notifyUsers(
  userIds: (string | null | undefined)[],
  requestId: string,
  text: string,
) {
  const ids = [...new Set(userIds.filter((id): id is string => Boolean(id)))];
  await prisma.notification.createMany({
    data: ids.map((userId) => ({ userId, requestId, text })),
  });
}

export async function notifyManagers(requestId: string, text: string) {
  const managers = await prisma.user.findMany({
    where: { role: "MANAGER", active: true },
    select: { id: true },
  });
  await notifyUsers(
    managers.map((manager) => manager.id),
    requestId,
    text,
  );
}

// Requesters have no login, so they can only be told by email.
export async function emailRequester(requestId: string, message: string) {
  const request = await prisma.workRequest.findUnique({
    where: { id: requestId },
    include: { link: true },
  });
  const to = request?.contactEmail;
  if (!request || !to) return;

  const address = `${process.env.AUTH_URL ?? "http://localhost:3000"}/r/${request.link.token}`;
  // after() sends the email once the page has answered, so nobody waits for it.
  after(() =>
    sendEmail(
      to,
      `${refNo(request)}: ${request.title}`,
      `Hello ${request.link.requesterName},\n\n${message}\n\nSee your request: ${address}\n`,
    ),
  );
}
