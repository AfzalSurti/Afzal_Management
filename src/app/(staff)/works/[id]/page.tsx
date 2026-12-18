import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/form";
import { TaskItem } from "@/components/task-item";
import {
  Badge,
  Card,
  Deadline,
  Detail,
  PageHeader,
  Progress,
} from "@/components/ui";
import { formatHours, formatMoment } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { getWorkFor } from "@/lib/works";
import { startTask } from "../../tasks/actions";
import { deleteWork, editWork } from "../actions";
import { WorkForm } from "../work-form";

export const metadata: Metadata = { title: "Work" };

export default async function WorkPage({ params }: PageProps<"/works/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const isManager = user.role === "MANAGER";
  const [work, departments, openTask] = await Promise.all([
    getWorkFor(user, id),
    prisma.department.findMany({ orderBy: { name: "asc" } }),
    prisma.task.findUnique({ where: { openFor: user.id } }),
  ]);
  const minutes = work.tasks.reduce(
    (sum, task) => sum + (task.minutes ?? 0),
    0,
  );

  return (
    <>
      <Link href="/works" className="link mb-3 inline-block text-sm">
        All works
      </Link>
      <PageHeader
        title={work.title}
        intro={`${work.personName}, ${work.department}`}
      >
        {!isManager &&
          (openTask ? (
            <Link href="/tasks" className="btn btn-quiet">
              {openTask.workId === work.id
                ? "End the open task"
                : "Another task is open"}
            </Link>
          ) : (
            <ActionForm action={startTask} className="">
              <input type="hidden" name="workId" value={work.id} />
              <SubmitButton>Start task</SubmitButton>
            </ActionForm>
          ))}
      </PageHeader>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-6">
          <Card title="Description">
            <p className="break-words whitespace-pre-line">
              {work.description}
            </p>
          </Card>
          <Card title="Tasks">
            {work.tasks.length === 0 ? (
              <p className="text-sm text-muted">
                Nobody has worked on this yet.
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {work.tasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    canEdit={task.userId === user.id}
                    showDay
                  />
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <div className="mb-4">
              {work.finishedAt ? (
                <Badge tone="good">Finished</Badge>
              ) : (
                <Badge tone="info">Open</Badge>
              )}
            </div>
            <dl className="space-y-4">
              <Detail label="Progress">
                <Progress value={work.progress} />
              </Detail>
              <Detail label="Time worked">{formatHours(minutes)}</Detail>
              <Detail label="Added">
                {formatMoment(work.createdAt)}
                {isManager && ` by ${work.createdBy.name}`}
              </Detail>
              <Detail
                label={`Needed in ${work.days} ${work.days === 1 ? "day" : "days"}`}
              >
                <Deadline date={work.dueDate} open={!work.finishedAt} />
              </Detail>
              {work.finishedAt && (
                <Detail label="Finished">
                  {formatMoment(work.finishedAt)}
                </Detail>
              )}
              <Detail label="Mobile number">
                {work.mobile && (
                  <a
                    href={`tel:${work.mobile.replace(/[^+\d]/g, "")}`}
                    className="link"
                  >
                    {work.mobile}
                  </a>
                )}
              </Detail>
            </dl>
          </Card>

          {!isManager && (
            <details className="card p-5">
              <summary className="font-semibold">Change this work</summary>
              <div className="mt-4 space-y-4">
                <WorkForm
                  action={editWork}
                  departments={departments.map((d) => d.name)}
                  work={work}
                />
                {work.tasks.length === 0 && (
                  <ActionForm action={deleteWork} className="">
                    <input type="hidden" name="id" value={work.id} />
                    <SubmitButton
                      small
                      look="danger"
                      confirm="Delete this work?"
                    >
                      Delete work
                    </SubmitButton>
                  </ActionForm>
                )}
              </div>
            </details>
          )}
        </div>
      </div>
    </>
  );
}
