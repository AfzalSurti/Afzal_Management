import Link from "next/link";
import {
  ActionForm,
  SelectField,
  SubmitButton,
  TextArea,
  TextField,
} from "@/components/form";
import { Card, Notice } from "@/components/ui";
import type { WorkRequest } from "@/generated/prisma/client";
import { dayToISO } from "@/lib/dates";
import { PRIORITY, QUEUE_STATUSES, toOptions } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import {
  approveRequest,
  moveTask,
  returnRequest,
  saveTechNotes,
  updatePlan,
  verifyRequest,
} from "./actions";

type Props = {
  request: WorkRequest;
  user: { id: string; role: "MANAGER" | "DEVELOPER" };
};

// Shows only the actions that make sense right now for this person.
export async function ActionPanel({ request, user }: Props) {
  return user.role === "MANAGER" ? (
    <ManagerPanel request={request} />
  ) : (
    <DeveloperPanel
      request={request}
      isMine={request.assignedToId === user.id}
    />
  );
}

async function ManagerPanel({ request }: { request: WorkRequest }) {
  const { id, status } = request;
  const inReview = status === "SUBMITTED" || status === "INFO_NEEDED";
  const inQueue = QUEUE_STATUSES.includes(status);

  const developers =
    inReview || inQueue
      ? await prisma.user.findMany({
          where: { role: "DEVELOPER", active: true },
          orderBy: { name: "asc" },
          select: { id: true, name: true },
        })
      : [];

  const planFields = (
    <>
      <SelectField
        label="Priority"
        name="finalPriority"
        options={toOptions(PRIORITY)}
        defaultValue={request.finalPriority ?? request.requestedPriority}
      />
      <TextField
        label="Deadline"
        name="finalDeadline"
        type="date"
        defaultValue={dayToISO(
          request.finalDeadline ?? request.requestedDeadline,
        )}
      />
      <SelectField
        label="Developer"
        name="assignedToId"
        placeholder="Choose…"
        options={developers.map((d) => ({ value: d.id, label: d.name }))}
        defaultValue={
          request.assignedToId ??
          (developers.length === 1 ? developers[0].id : "")
        }
      />
      <TextArea
        label="Note for the developer"
        name="managerNote"
        rows={3}
        optional
        defaultValue={request.managerNote ?? ""}
      />
    </>
  );

  if (inReview) {
    return (
      <>
        {status === "INFO_NEEDED" && (
          <Notice tone="warn">Waiting for the requester to add details.</Notice>
        )}
        <Card title="Approve">
          {developers.length === 0 && (
            <div className="mb-4">
              <Notice tone="warn">
                Add a developer on the{" "}
                <Link href="/people" className="underline">
                  People
                </Link>{" "}
                page first.
              </Notice>
            </div>
          )}
          <ActionForm
            action={approveRequest.bind(null, id)}
            className="space-y-4"
          >
            {planFields}
            <SubmitButton>Approve request</SubmitButton>
          </ActionForm>
        </Card>
        <Card title="Or send it back">
          <ActionForm
            action={returnRequest.bind(null, id)}
            className="space-y-4"
          >
            <TextArea
              label="Remark for the requester"
              name="remark"
              rows={3}
              hint="They will read this on their page."
            />
            <div className="flex flex-wrap gap-2">
              <SubmitButton look="quiet" name="intent" value="info">
                Ask for details
              </SubmitButton>
              <SubmitButton
                look="danger"
                name="intent"
                value="reject"
                confirm="Reject this request? This can't be undone."
              >
                Reject
              </SubmitButton>
            </div>
          </ActionForm>
        </Card>
      </>
    );
  }

  if (status === "COMPLETED") {
    return (
      <Card title="Verify the work">
        <p className="mb-4 text-sm text-muted">
          Check the result. Close it if it is right, or send it back with a
          remark.
        </p>
        <ActionForm action={verifyRequest.bind(null, id)} className="space-y-4">
          <TextArea
            label="Remark for the developer"
            name="remark"
            rows={3}
            optional
          />
          <div className="flex flex-wrap gap-2">
            <SubmitButton name="intent" value="close">
              Close request
            </SubmitButton>
            <SubmitButton look="danger" name="intent" value="reopen">
              Send back
            </SubmitButton>
          </div>
        </ActionForm>
      </Card>
    );
  }

  if (inQueue) {
    return (
      <>
        <Card title="Plan">
          <ActionForm action={updatePlan.bind(null, id)} className="space-y-4">
            {planFields}
            <SubmitButton>Save plan</SubmitButton>
          </ActionForm>
          <p className="mt-4 text-sm text-muted">
            To change what is done first, use{" "}
            <Link href="/order" className="link">
              Task order
            </Link>
            .
          </p>
        </Card>
        {(status === "IN_PROGRESS" || status === "ON_HOLD") && (
          <Card title={status === "ON_HOLD" ? "Paused" : "Pause"}>
            <ActionForm action={moveTask.bind(null, id)} className="space-y-4">
              {status === "IN_PROGRESS" && (
                <TextArea label="Why pause it?" name="note" rows={2} />
              )}
              <SubmitButton
                look="quiet"
                name="intent"
                value={status === "ON_HOLD" ? "start" : "hold"}
              >
                {status === "ON_HOLD" ? "Continue work" : "Put on hold"}
              </SubmitButton>
            </ActionForm>
          </Card>
        )}
      </>
    );
  }
  return null;
}

function DeveloperPanel({
  request,
  isMine,
}: {
  request: WorkRequest;
  isMine: boolean;
}) {
  const { id, status } = request;
  const finished = status === "REJECTED" || status === "CLOSED";
  const canStart =
    status === "APPROVED" || status === "REOPENED" || status === "ON_HOLD";

  return (
    <>
      {isMine && canStart && (
        <Card title={status === "ON_HOLD" ? "Paused" : "Ready to start"}>
          <ActionForm action={moveTask.bind(null, id)} className="space-y-3">
            <SubmitButton name="intent" value="start">
              {status === "ON_HOLD" ? "Continue work" : "Start work"}
            </SubmitButton>
          </ActionForm>
        </Card>
      )}

      {isMine && status === "IN_PROGRESS" && (
        <Card title="Update the task">
          <Link
            href={`/calendar?task=${id}#log`}
            className="btn btn-quiet mb-5 w-full"
          >
            Log today&apos;s work
          </Link>
          <ActionForm action={moveTask.bind(null, id)} className="space-y-4">
            <TextArea
              label="Note"
              name="note"
              rows={3}
              hint="What you finished, or why it is paused. The manager reads this."
            />
            <div className="flex flex-wrap gap-2">
              <SubmitButton name="intent" value="complete">
                Mark complete
              </SubmitButton>
              <SubmitButton look="quiet" name="intent" value="hold">
                Put on hold
              </SubmitButton>
            </div>
          </ActionForm>
        </Card>
      )}

      {status === "COMPLETED" && (
        <Notice tone="info">
          Finished. Waiting for the manager to check it.
        </Notice>
      )}

      {!finished && (
        <Card title="Technical notes">
          <p className="mb-4 text-sm text-muted">
            Only the team sees these, never the requester.
          </p>
          <ActionForm
            action={saveTechNotes.bind(null, id)}
            className="space-y-4"
          >
            <TextArea
              label="Notes"
              name="techNotes"
              rows={4}
              optional
              defaultValue={request.techNotes ?? ""}
            />
            <TextField
              label="Tools and technology"
              name="techStack"
              maxLength={300}
              optional
              defaultValue={request.techStack ?? ""}
            />
            <TextField
              label="Estimate in hours"
              name="estimateHours"
              type="number"
              min={0.5}
              step={0.5}
              optional
              defaultValue={request.estimateHours ?? ""}
            />
            <SubmitButton look="quiet">Save notes</SubmitButton>
          </ActionForm>
        </Card>
      )}
    </>
  );
}
