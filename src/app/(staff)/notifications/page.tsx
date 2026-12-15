import type { Metadata } from "next";
import { Empty, PageHeader } from "@/components/ui";
import { formatMoment } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { markAllRead, openNotification } from "./actions";

export const metadata: Metadata = { title: "Notifications" };

export default async function NotificationsPage() {
  const user = await requireUser();
  const items = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <>
      <PageHeader title="Notifications">
        {items.some((item) => !item.readAt) && (
          <form action={markAllRead}>
            <button className="btn btn-quiet">Mark all as read</button>
          </form>
        )}
      </PageHeader>
      {items.length === 0 ? (
        <Empty title="Nothing new">
          You will see news about requests and tasks here.
        </Empty>
      ) : (
        <ul className="card divide-y divide-line overflow-hidden">
          {items.map((item) => (
            <li key={item.id}>
              {/* A button, not a link: opening it also marks it as read. */}
              <form action={openNotification}>
                <input type="hidden" name="id" value={item.id} />
                <button className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-sunken focus-visible:-outline-offset-2">
                  <span
                    className={`size-2 shrink-0 rounded-full ${item.readAt ? "" : "bg-accent"}`}
                  />
                  <span
                    className={`min-w-0 flex-1 break-words ${item.readAt ? "" : "font-semibold"}`}
                  >
                    {item.text}
                    {!item.readAt && <span className="sr-only"> (unread)</span>}
                  </span>
                  <span className="shrink-0 text-muted">
                    {formatMoment(item.createdAt)}
                  </span>
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
