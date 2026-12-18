import Link from "next/link";
import type { ReactNode } from "react";
import { deleteTask, editTask } from "@/app/(staff)/tasks/actions";
import {
  ActionForm,
  SubmitButton,
  TextArea,
  TextField,
} from "@/components/form";
import { ProgressField } from "@/components/progress-field";
import { Badge } from "@/components/ui";
import type { FormAction } from "@/lib/form";
import {
  formatDay,
  formatHours,
  formatTime,
  isoToDay,
  momentToISO,
} from "@/lib/dates";

// The questions asked when a task ends, and again when it is changed later.
export function ResultForm({
  action,
  task,
  progress,
  timeHint,
  button,
}: {
  action: FormAction;
  task: { id: string; minutes: number | null; description: string | null };
  progress: number;
  timeHint?: ReactNode;
  button: string;
}) {
  return (
    <ActionForm action={action} className="space-y-4">
      <input type="hidden" name="id" value={task.id} />
      <TextArea
        label="What did you do?"
        name="description"
        rows={3}
        maxLength={3000}
        defaultValue={task.description ?? ""}
      />
      <ProgressField start={progress} />
      <div>
        <div className="grid max-w-xs grid-cols-2 gap-3">
          <TextField
            label="Hours"
            name="hours"
            type="number"
            min={0}
            max={24}
            step={1}
            optional={task.minutes === null}
            defaultValue={
              task.minutes === null ? "" : Math.floor(task.minutes / 60)
            }
          />
          <TextField
            label="Minutes"
            name="minutes"
            type="number"
            min={0}
            max={59}
            step={1}
            optional={task.minutes === null}
            defaultValue={task.minutes === null ? "" : task.minutes % 60}
          />
        </div>
        {timeHint && <p className="mt-1 text-sm text-muted">{timeHint}</p>}
      </div>
      <SubmitButton>{button}</SubmitButton>
    </ActionForm>
  );
}

export function TaskItem({
  task,
  canEdit,
  showDay,
  showPerson,
}: {
  task: {
    id: string;
    startedAt: Date;
    endedAt: Date | null;
    minutes: number | null;
    description: string | null;
    progress: number | null;
    user: { name: string };
    work?: {
      id: string;
      title: string;
      personName: string;
      department: string;
    };
  };
  canEdit: boolean;
  showDay?: boolean;
  showPerson?: boolean;
}) {
  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          {task.work && (
            <Link href={`/works/${task.work.id}`} className="link">
              {task.work.title}
            </Link>
          )}
          <p className="text-sm text-muted">
            {showDay && `${formatDay(isoToDay(momentToISO(task.startedAt)))}, `}
            {showPerson && `${task.user.name}, `}
            started {formatTime(task.startedAt)}
            {task.work &&
              `, for ${task.work.personName} (${task.work.department})`}
          </p>
        </div>
        {task.endedAt ? (
          <p className="text-sm whitespace-nowrap">
            <span className="font-semibold tabular-nums">
              {formatHours(task.minutes ?? 0)}
            </span>
            <span className="text-muted">, progress {task.progress}%</span>
          </p>
        ) : (
          <Badge tone="info">Working now</Badge>
        )}
      </div>
      {task.description && (
        <p className="mt-1.5 break-words whitespace-pre-line">
          {task.description}
        </p>
      )}
      {canEdit && task.endedAt && (
        <details className="no-print mt-2">
          <summary className="w-fit text-sm text-accent">Change</summary>
          <div className="mt-3 max-w-lg space-y-3">
            <ResultForm
              action={editTask}
              task={task}
              progress={task.progress ?? 0}
              button="Save changes"
            />
            <ActionForm action={deleteTask} className="">
              <input type="hidden" name="id" value={task.id} />
              <SubmitButton
                small
                look="danger"
                confirm="Delete this task and its time?"
              >
                Delete task
              </SubmitButton>
            </ActionForm>
          </div>
        </details>
      )}
    </li>
  );
}
