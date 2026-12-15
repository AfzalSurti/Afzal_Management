import { downloadResponse } from "@/lib/download";
import { prisma } from "@/lib/prisma";
import { visibleTo } from "@/lib/requests";
import { getCurrentUser } from "@/lib/session";

// Files for the team: only if you may see the request they belong to.
export async function GET(_: Request, { params }: RouteContext<"/files/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Please log in", { status: 401 });

  const file = await prisma.attachment.findFirst({
    where: { id: (await params).id, request: visibleTo(user) },
  });
  return file
    ? downloadResponse(file)
    : new Response("File not found", { status: 404 });
}
