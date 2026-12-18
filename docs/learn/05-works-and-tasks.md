# Lesson 5: Works and tasks

After this lesson you can follow a work from "added" to "finished" through the code.

## 1. Two ideas

- A **work** is something a person asked for: who, which department, mobile, what, and in how many days.
- A **task** is one sitting on a work: you start it, you do it, you end it and write what you did.

One work has many tasks. Each task moves the progress forward, and 100% means the work is finished.

```
Add a work -> Start task -> End task (time, what you did, progress) -> ... -> 100% = finished
```

## 2. Where the code is

| What | File |
|---|---|
| The tables | `prisma/schema.prisma` (`Work`, `Task`) |
| Add, change, delete a work | `src/app/(staff)/works/actions.ts` |
| The form for a work | `src/app/(staff)/works/work-form.tsx` |
| Start, end, change, delete a task | `src/app/(staff)/tasks/actions.ts` |
| The "start or end a task" box | `src/components/current-task.tsx` |
| The running clock | `src/components/timer.tsx` |
| Who may see what | `src/lib/works.ts` |

## 3. Dates that fill themselves in

`createdAt DateTime @default(now())` tells the **database** to write the moment the row is made. Nobody can type a wrong date.

The day the work is needed is calculated once: `addDays(todayISO(), data.days)`. If you change the number of days later, we count again from the day the work was added.

## 4. Only one open task: the database checks it

```prisma
openFor String? @unique
```

While a task is open, `openFor` holds your user id. When it ends, it becomes empty. `@unique` means two rows can't have the same value, so the database **refuses** a second open task, even if you click "Start" in two tabs at once. Empty values don't count, so you can have many ended tasks.

In `startTask` we catch that refusal (error code `P2002`) and show a friendly message.

## 5. How long was the task?

- The clock: `endedAt - startedAt`, in whole minutes.
- Or what you type in **Hours** and **Minutes**, if you forgot to start or end on time.
- After more than 12 hours we don't trust the clock any more and ask you to type the time.

## 6. Progress comes from the newest task

`updateProgress` in `src/lib/works.ts` takes the progress of the newest ended task and writes it on the work. We call it after **every** change: end, edit, delete. So the work and its tasks can never disagree. It runs inside a **transaction**: all steps succeed together, or none.

## 7. Who may see what

```ts
user.role === "MANAGER" ? {} : { createdById: user.id }
```

A manager has no limit. A developer finds only their own works. For someone else's work the page says "not found".

## 8. Try it yourself

1. Add a work for 3 days. Which date is shown under "Needed by"?
2. Start a task, open the Tasks page in a second tab and press Start there too. What happens?
3. End a task at 100%, then change it to 60%. Is the work open again?

<details>
<summary>Answers</summary>

1. Today plus 3 days.
2. You get "You already have an open task", because `openFor` is unique.
3. Yes. `updateProgress` runs again and clears `finishedAt`.

</details>
