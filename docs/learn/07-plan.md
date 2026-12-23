# Lesson 7: The Plan page

After this lesson you can follow one planned task from "the developer adds it" to "the manager puts it in order" to "the developer starts it".

## 1. The idea

```
Developer plans tasks for a day  ->  Manager gives each an order (0 = first) and a time
        ->  Developer sees "Manager: do it as number 0, for 2h"  ->  Start task  ->  time is counted
```

A **plan** is not a task. A plan says what you *want* to do on a day. A **task** is what you *really* did, with a start and an end. One plan can have several tasks, for example one in the morning and one after lunch.

## 2. Where the code is

| What | File |
|---|---|
| The table | `prisma/schema.prisma`, model `Plan` |
| The change to the database | `prisma/migrations/20261223090000_plans/migration.sql` |
| Add, remove, decide | `src/app/(staff)/plan/actions.ts` |
| The page | `src/app/(staff)/plan/page.tsx` |
| Start a task from a plan | `startTask` in `src/app/(staff)/tasks/actions.ts` |
| The menu item | `src/app/(staff)/layout.tsx` |

## 3. The table

```prisma
model Plan {
  day         DateTime  @db.Date   // only a day, no clock time
  position    Int?                 // the manager's order. Empty = not decided
  minutes     Int?                 // the time the manager gives
  note        String?              // the manager's remark
  decidedAt   DateTime?            // empty = the manager has not looked yet
  tasks       Task[]               // the real work done for this plan
}
```

- `Int?`: the **`?`** means the value may be empty (`null`). We use empty for "not decided yet", which is different from `0`, the first place.
- A task got one new column, `planId`. With `onDelete: SetNull`, removing a plan does **not** delete the tasks. They just forget the plan, so worked hours are never lost.

The migration was written with `prisma migrate diff`. It compares the old schema with the new one and writes the SQL, without needing a database.

## 4. Sorting with empty values

```ts
orderBy: [
  { position: { sort: "asc", nulls: "last" } },
  { createdAt: "asc" },
]
```

First the manager's numbers, 0, 1, 2…. Plans without a number come **last**, in the order they were added.

## 5. Who may do what

| Action | Who | The check |
|---|---|---|
| `addPlan` | developer | `requireRole("DEVELOPER")`, and the work must be their own (`createdById: user.id`) |
| `deletePlan` | developer | only their own plan (`userId: user.id`) |
| `decidePlan` | manager | `requireRole("MANAGER")` |

Every server action checks this itself. Hiding a button is not enough, because anyone can send a form by hand.

## 6. Empty boxes

```ts
z.union([z.literal(""), z.coerce.number()...])
  .transform((value) => (value === "" ? undefined : value))
```

A form always sends text. An empty box sends `""`. We turn `""` into `undefined`, which means "the manager left it empty", and save it as `null`. A number is checked: whole, not below 0.

Hours and minutes are added up into **minutes only** (`hours * 60 + minutes`), just like tasks, so the totals are always exact.

## 7. Start a task from a plan

The **Start task** button sends only `planId`. `startTask` looks up the plan, checks that it is yours, and takes the work from the plan. The new task saves `planId`, so the Plan page can show **Spent 1h 30m of 2h**. If you spend more than the time given, the number turns red.

## 8. Try it yourself

1. As the developer, plan two tasks for tomorrow. In which order do they show?
2. As the manager, give the second one order `0` and 1 hour. What changes for the developer?
3. Start the task, end it after a few minutes, and look at "Spent".
4. Remove the plan. Is the task still on the Tasks page?

<details>
<summary>Answers</summary>

1. In the order you added them, because neither has a number yet.
2. It moves to the top, shows `0`, and the blue box says "Manager: do it as number 0, for 1h".
3. "Spent" shows the minutes of the ended task, out of 1h.
4. Yes. `onDelete: SetNull` only clears `planId`.

</details>
