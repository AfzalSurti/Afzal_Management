import Link from "next/link";
import { deleteTask, endTask, startTask } from "@/app/(staff)/tasks/actions";
import { ActionForm, SelectField, SubmitButton } from "@/components/form";
import { ResultForm } from "@/components/task-item";
import { Timer } from "@/components/timer";
import { Card } from "@/components/ui";
import { formatMoment } from "@/lib/dates";
import { prisma } from "@/lib/prisma";

// The heart of the app: start a task, or end the one that is open.
export async function CurrentTask({ userId }: { userId: string }) {
  const task = await prisma.task.findUnique({
    where: { openFor: userId },
    include: { work: true },
  });

  if (task)
    return (
      <section className="card border-accent p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-sm font-medium text-accent">Task is open</h2>
            <Link
              href={`/works/${task.work.id}`}
              className="mt-1 block text-xl font-semibold break-words hover:underline"
            >
              {task.work.title}
            </Link>
            <p className="mt-1 text-sm text-muted">
              For {task.work.personName}, {task.work.department}. Started{" "}
              {formatMoment(task.startedAt)}.
            </p>
          </div>
          <p className="text-3xl font-semibold">
            <Timer since={task.startedAt.getTime()} />
          </p>
        </div>
        <ResultForm
          key={task.id}
          action={endTask}
          task={task}
          progress={task.work.progress}
          timeHint="Leave empty to use the clock. Fill in only if the clock is wrong."
          button="End task"
        />
        <div className="mt-4 border-t border-line pt-4">
          <ActionForm action={deleteTask} className="">
            <input type="hidden" name="id" value={task.id} />
            <SubmitButton
              small
              look="quiet"
              confirm="Cancel this task? Its time is not saved."
            >
              Started by mistake? Cancel
            </SubmitButton>
          </ActionForm>
        </div>
      </section>
    );

  const works = await prisma.work.findMany({
    where: { createdById: userId, finishedAt: null },
    orderBy: { dueDate: "asc" },
    select: { id: true, title: true, personName: true },
  });

  return (
    <Card title="Start a task">
      {works.length === 0 ? (
        <p className="text-muted">
          First{" "}
          <Link href="/works" className="link">
            add a work
          </Link>
          . Then you can start a task for it here.
        </p>
      ) : (
        <ActionForm action={startTask} className="space-y-4 sm:max-w-lg">
          <SelectField
            label="Which work?"
            name="workId"
            placeholder="Choose a work"
            options={works.map((work) => ({
              value: work.id,
              label: `${work.title} (${work.personName})`,
            }))}
          />
          <SubmitButton>Start task</SubmitButton>
        </ActionForm>
      )}
    </Card>
  );
}
