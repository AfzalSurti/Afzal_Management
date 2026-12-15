// Pieces of a request shown to both the team and the requester.
import type { ReactNode } from "react";
import { Badge, Detail } from "@/components/ui";
import type {
  Activity,
  Attachment,
  Message,
  WorkRequest,
} from "@/generated/prisma/client";
import { formatDay, formatMoment } from "@/lib/dates";
import { MESSAGE_KIND, PRIORITY, WORK_TYPE } from "@/lib/labels";

export function RequestDetails({ request }: { request: WorkRequest }) {
  return (
    <dl className="space-y-5">
      <Detail label="What is needed">{request.description}</Detail>
      <Detail label="Problem it solves">{request.objective}</Detail>
      <div>
        <dt className="text-sm text-muted">Must have</dt>
        <dd>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {request.features.map((feature, index) => (
              <li key={index} className="break-words">
                {feature}
              </li>
            ))}
          </ul>
        </dd>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Detail label="Type of work">{WORK_TYPE[request.workType]}</Detail>
        <Detail label="Who will use it">{request.expectedUsers}</Detail>
        <Detail label="Data or existing system">{request.dataSource}</Detail>
        <Detail label="Wanted by">
          {formatDay(request.requestedDeadline)}
        </Detail>
        <Detail label="Priority asked for">
          {PRIORITY[request.requestedPriority].label}
        </Detail>
        <Detail label="Why this date or priority">
          {request.urgencyReason}
        </Detail>
      </div>
    </dl>
  );
}

export function Attachments({
  files,
  base,
}: {
  files: Attachment[];
  base: string;
}) {
  if (files.length === 0)
    return <p className="text-sm text-muted">No files attached.</p>;
  return (
    <ul className="space-y-2 text-sm">
      {files.map((file) => (
        <li key={file.id} className="flex items-baseline justify-between gap-3">
          {/* A plain <a>: this downloads a file, it does not open a page. */}
          <a href={`${base}/${file.id}`} className="link min-w-0 break-all">
            {file.fileName}
          </a>
          <span className="shrink-0 text-muted">
            {file.size < 1024 * 1024
              ? `${Math.max(1, Math.round(file.size / 1024))} KB`
              : `${(file.size / 1024 / 1024).toFixed(1)} MB`}
          </span>
        </li>
      ))}
    </ul>
  );
}

type ThreadMessage = Message & { author: { name: string } | null };

export function Thread({
  messages,
  requesterName,
  children,
}: {
  messages: ThreadMessage[];
  requesterName: string;
  children?: ReactNode; // the form for a new message
}) {
  return (
    <div className="space-y-5">
      {messages.length === 0 ? (
        <p className="text-sm text-muted">No messages yet.</p>
      ) : (
        <ol className="space-y-4">
          {messages.map((message) => (
            <li
              key={message.id}
              className={`rounded-lg px-4 py-3 ${
                message.authorId
                  ? "bg-sunken sm:mr-10"
                  : "bg-accent-soft sm:ml-10"
              }`}
            >
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                <span className="font-medium">
                  {message.author?.name ?? requesterName}
                </span>
                <span className="text-muted">
                  {formatMoment(message.createdAt)}
                </span>
                {message.kind !== "REPLY" && (
                  <Badge tone={message.kind === "QUERY" ? "warn" : "info"}>
                    {MESSAGE_KIND[message.kind]}
                  </Badge>
                )}
              </p>
              <p className="mt-1 break-words whitespace-pre-line">
                {message.body}
              </p>
            </li>
          ))}
        </ol>
      )}
      {children}
    </div>
  );
}

type TimelineItem = Activity & { actor: { name: string } | null };

export function Timeline({
  items,
  requesterName,
}: {
  items: TimelineItem[];
  requesterName: string;
}) {
  return (
    <ol className="space-y-4 border-l-2 border-line pl-4 text-sm">
      {items.map((item) => (
        <li key={item.id}>
          <p>
            <span className="font-medium">
              {item.actor?.name ?? requesterName}
            </span>{" "}
            {item.summary}
          </p>
          {item.remark && (
            <p className="mt-1 break-words whitespace-pre-line text-muted">
              “{item.remark}”
            </p>
          )}
          <p className="text-xs text-muted">{formatMoment(item.createdAt)}</p>
        </li>
      ))}
    </ol>
  );
}
