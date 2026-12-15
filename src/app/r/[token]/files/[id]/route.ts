import { downloadResponse } from "@/lib/download";
import { prisma } from "@/lib/prisma";

// Files for the requester: only with their own secret link.
export async function GET(
  _: Request,
  { params }: RouteContext<"/r/[token]/files/[id]">,
) {
  const { token, id } = await params;
  const file = await prisma.attachment.findFirst({
    where: { id, request: { link: { token, disabledAt: null } } },
  });
  return file
    ? downloadResponse(file)
    : new Response("File not found", { status: 404 });
}
