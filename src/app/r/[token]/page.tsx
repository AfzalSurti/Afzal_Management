import type { Metadata } from "next";
import type { ReactNode } from "react";
import { ActionForm, SubmitButton, TextArea } from "@/components/form";
import { Logo } from "@/components/logo";
import {
  Attachments,
  RequestDetails,
  Thread,
  Timeline,
} from "@/components/request-parts";
import { Badge, Card, Notice } from "@/components/ui";
import type { RequestStatus } from "@/generated/prisma/enums";
import { formatDay, isoToDay, todayISO } from "@/lib/dates";
import {
  FINISHED_STATUSES,
  refNo,
  REQUESTER_STATUS,
  STATUS,
} from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { sendReply } from "./actions";
import { RequestForm } from "./request-form";

export const metadata: Metadata = {
  title: "Your request",
  robots: { index: false, follow: false }, // keep secret links out of search engines
};

const STAGES = ["Sent", "Approved", "Being built", "Final check", "Finished"];
const STAGE_OF: Record<RequestStatus, number> = {
  SUBMITTED: 0,
  INFO_NEEDED: 0,
  REJECTED: 0,
  APPROVED: 1,
  IN_PROGRESS: 2,
  ON_HOLD: 2,
  REOPENED: 2,
  COMPLETED: 3,
  CLOSED: 4,
};

function Frame({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-8">
        <Logo />
      </div>
      {children}
    </main>
  );
}

function Progress({ status }: { status: RequestStatus }) {
  const now = STAGE_OF[status];
  return (
    <ol className="grid grid-cols-5 gap-1.5 text-xs sm:text-sm">
      {STAGES.map((stage, index) => (
        <li
          key={stage}
          aria-current={index === now ? "step" : undefined}
          className={`border-t-4 pt-2 ${
            index <= now ? "border-accent" : "border-line text-muted"
          } ${index === now ? "font-semibold" : ""}`}
        >
          {stage}
        </li>
      ))}
    </ol>
  );
}

export default async function RequestPage({ params }: PageProps<"/r/[token]">) {
  const { token } = await params;
  const link = await prisma.requestLink.findFirst({
    where: { token, disabledAt: null },
    include: {
      department: true,
      request: {
        include: {
          attachments: { orderBy: { createdAt: "asc" } },
          messages: {
            include: { author: { select: { name: true } } },
            orderBy: { createdAt: "asc" },
          },
          activities: {
            where: { visibleToRequester: true },
            include: { actor: { select: { name: true } } },
            orderBy: { createdAt: "desc" },
          },
        },
      },
    },
  });

  const expired =
    link &&
    !link.request &&
    link.expiresAt &&
    link.expiresAt < isoToDay(todayISO());
  if (!link || expired) {
    return (
      <Frame>
        <div className="card p-8">
          <h1 className="text-xl font-semibold">This link is not active</h1>
          <p className="mt-2 text-muted">
            It may have expired or been switched off. Please ask the development
            team for a new link.
          </p>
        </div>
      </Frame>
    );
  }

  const { request } = link;
  if (!request) {
    return (
      <Frame>
        <h1 className="text-3xl font-semibold tracking-tight">
          Hello {link.requesterName}, what do you need built?
        </h1>
        <p className="mt-2 mb-6 text-muted">
          For the {link.department.name} department. Keep this link: you will
          follow the progress here too.
        </p>
        <div className="card p-5 sm:p-8">
          <RequestForm token={token} email={link.contactEmail} />
        </div>
      </Frame>
    );
  }

  const canEdit =
    request.status === "SUBMITTED" || request.status === "INFO_NEEDED";
  const canWrite = !FINISHED_STATUSES.includes(request.status);
  const latestRemark = request.activities.find((item) => item.remark)?.remark;

  return (
    <Frame>
      <p className="text-sm text-muted">
        {refNo(request)} · {link.requesterName}, {link.department.name}
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight break-words">
        {request.title}
      </h1>

      <div className="card mt-6 space-y-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge tone={STATUS[request.status].tone}>
            {REQUESTER_STATUS[request.status]}
          </Badge>
          {request.finalDeadline && canWrite && (
            <p className="text-sm text-muted">
              Planned for {formatDay(request.finalDeadline)}
            </p>
          )}
        </div>
        {request.status !== "REJECTED" && <Progress status={request.status} />}
        {request.status === "INFO_NEEDED" && (
          <Notice tone="warn">
            <p className="font-medium">The manager needs more details</p>
            <p className="mt-1 whitespace-pre-line">{latestRemark}</p>
            <p className="mt-2">Change your request below and send it again.</p>
          </Notice>
        )}
        {request.status === "REJECTED" && (
          <Notice tone="bad">
            <p className="font-medium">This request was not approved</p>
            <p className="mt-1 whitespace-pre-line">{latestRemark}</p>
          </Notice>
        )}
        {request.awaitingReply && canWrite && (
          <Notice tone="warn">
            The development team asked you a question. Please answer it below.
          </Notice>
        )}
      </div>

      <div className="mt-6 space-y-6">
        {canEdit && (
          <details
            className="card p-5 sm:p-6"
            open={request.status === "INFO_NEEDED"}
          >
            <summary className="font-semibold">Change your request</summary>
            <div className="mt-6">
              <RequestForm token={token} request={request} />
            </div>
          </details>
        )}

        <Card title="Messages">
          <Thread messages={request.messages} requesterName="You">
            {canWrite && (
              <ActionForm
                action={sendReply.bind(null, token)}
                resetOnSuccess
                className="space-y-3"
              >
                <TextArea
                  label="Write a message"
                  name="body"
                  rows={3}
                  maxLength={3000}
                />
                <SubmitButton>Send message</SubmitButton>
              </ActionForm>
            )}
          </Thread>
        </Card>

        <Card title="What you asked for">
          <RequestDetails request={request} />
          <h3 className="mt-6 mb-2 text-sm text-muted">Files</h3>
          <Attachments files={request.attachments} base={`/r/${token}/files`} />
        </Card>

        <Card title="History">
          <Timeline items={request.activities} requesterName="You" />
        </Card>
      </div>
    </Frame>
  );
}
