import type { Metadata } from "next";
import {
  ActionForm,
  SelectField,
  SubmitButton,
  TextArea,
} from "@/components/form";
import {
  Attachments,
  RequestDetails,
  Thread,
  Timeline,
} from "@/components/request-parts";
import {
  Card,
  Deadline,
  Detail,
  Notice,
  PriorityBadge,
  StatusBadge,
} from "@/components/ui";
import { formatDay, formatHours } from "@/lib/dates";
import { FINISHED_STATUSES, QUEUE_STATUSES, refNo } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { getRequestFor } from "@/lib/requests";
import { requireUser } from "@/lib/session";
import { ActionPanel } from "./action-panel";
import { postMessage } from "./actions";

export const metadata: Metadata = { title: "Request" };

export default async function RequestDetailPage({
  params,
}: PageProps<"/requests/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const request = await getRequestFor(user, id); // "not found" if they may not see it

  const author = { select: { name: true } };
  const [attachments, messages, activities, logs] = await Promise.all([
    prisma.attachment.findMany({
      where: { requestId: id },
      orderBy: { createdAt: "asc" },
    }),
    prisma.message.findMany({
      where: { requestId: id },
      include: { author },
      orderBy: { createdAt: "asc" },
    }),
    prisma.activity.findMany({
      where: { requestId: id },
      include: { actor: author },
      orderBy: { createdAt: "desc" },
    }),
    prisma.dailyLog.findMany({
      where: { requestId: id },
      include: { user: author },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    }),
  ]);

  const { link } = request;
  const inQueue = QUEUE_STATUSES.includes(request.status);
  const totalMinutes = logs.reduce((sum, log) => sum + log.minutes, 0);
  const contact = [request.contactEmail, request.contactPhone]
    .filter(Boolean)
    .join("\n");

  return (
    <>
      <header className="mb-6">
        <p className="text-sm text-muted">
          {refNo(request)} · {link.requesterName}, {link.department.name}
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight break-words">
          {request.title}
        </h1>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <StatusBadge status={request.status} />
          <PriorityBadge
            priority={request.finalPriority ?? request.requestedPriority}
          />
          {inQueue && request.position && (
            <span className="text-sm text-muted">
              Task number {request.position}
            </span>
          )}
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        {/* On phones the actions come first, because they are the reason to open this page. */}
        <div className="space-y-6 lg:order-2">
          <ActionPanel request={request} user={user} />
          {request.finalDeadline && (
            <Card title="At a glance">
              <dl className="space-y-4">
                <div>
                  <dt className="text-sm text-muted">Deadline</dt>
                  <dd>
                    <Deadline date={request.finalDeadline} open={inQueue} />
                  </dd>
                </div>
                <Detail label="Developer">{request.assignedTo?.name}</Detail>
                <Detail label="Time spent">
                  {formatHours(totalMinutes)}
                  {request.estimateHours
                    ? ` of about ${request.estimateHours}h`
                    : ""}
                </Detail>
              </dl>
            </Card>
          )}
        </div>

        <div className="min-w-0 space-y-6">
          {request.status === "REOPENED" && (
            <Notice tone="bad">
              <p className="font-medium">The manager sent this back</p>
              <p className="mt-1 whitespace-pre-line">
                {activities.find((item) => item.remark)?.remark}
              </p>
            </Notice>
          )}
          {request.managerNote && (
            <Notice tone="info">
              <p className="font-medium">Note from the manager</p>
              <p className="mt-1 whitespace-pre-line">{request.managerNote}</p>
            </Notice>
          )}
          {request.completionNote && (
            <Notice tone="good">
              <p className="font-medium">What the developer finished</p>
              <p className="mt-1 whitespace-pre-line">
                {request.completionNote}
              </p>
            </Notice>
          )}

          <Card title="The request">
            <RequestDetails request={request} />
            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <dl>
                <Detail label="Contact">{contact}</Detail>
              </dl>
              <div>
                <h3 className="mb-1 text-sm text-muted">Files</h3>
                <Attachments files={attachments} base="/files" />
              </div>
            </div>
          </Card>

          {user.role === "MANAGER" &&
            (request.techNotes ||
              request.techStack ||
              request.estimateHours) && (
              <Card title="Developer's notes">
                <dl className="space-y-4">
                  <Detail label="Notes">{request.techNotes}</Detail>
                  <Detail label="Tools and technology">
                    {request.techStack}
                  </Detail>
                  <Detail label="Estimate">
                    {request.estimateHours && `${request.estimateHours} hours`}
                  </Detail>
                </dl>
              </Card>
            )}

          <Card title="Messages with the requester">
            <Thread messages={messages} requesterName={link.requesterName}>
              {request.awaitingReply && (
                <Notice tone="warn">
                  Waiting for {link.requesterName} to answer.
                </Notice>
              )}
              {!FINISHED_STATUSES.includes(request.status) && (
                <ActionForm
                  action={postMessage.bind(null, id)}
                  resetOnSuccess
                  className="space-y-3"
                >
                  <TextArea
                    label="New message"
                    name="body"
                    rows={3}
                    maxLength={3000}
                  />
                  <div className="flex flex-wrap items-end gap-3">
                    <div className="w-56">
                      <SelectField
                        label="Kind"
                        name="kind"
                        options={[
                          { value: "UPDATE", label: "Update (just to inform)" },
                          {
                            value: "QUERY",
                            label: "Question (needs an answer)",
                          },
                        ]}
                      />
                    </div>
                    <SubmitButton>Send</SubmitButton>
                  </div>
                </ActionForm>
              )}
            </Thread>
          </Card>

          <Card title={`Work log · ${formatHours(totalMinutes)}`}>
            {logs.length === 0 ? (
              <p className="text-sm text-muted">No work logged yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {logs.map((log) => (
                  <li key={log.id} className="py-3 first:pt-0 last:pb-0">
                    <p className="flex justify-between gap-3 text-sm">
                      <span className="text-muted">
                        {formatDay(log.date)} · {log.user.name}
                      </span>
                      <span className="font-medium tabular-nums">
                        {formatHours(log.minutes)}
                      </span>
                    </p>
                    <p className="mt-0.5 break-words whitespace-pre-line">
                      {log.description}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="History">
            <Timeline items={activities} requesterName={link.requesterName} />
          </Card>
        </div>
      </div>
    </>
  );
}
