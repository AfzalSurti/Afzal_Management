# Lesson 6: Dashboards and reports

After this lesson you can explain how the minutes of a task become the numbers on the dashboard.

## 1. One report, three places

`loadReport(days, userId)` in `src/lib/reports.ts` makes every number. Three pages use it:

| Page | Asks for |
|---|---|
| Developer dashboard | last 7 days, only you |
| Manager dashboard | last 7 days, everyone |
| Reports | the period and person you choose |

Because there is only one function, the same question always gets the same answer.

## 2. Adding up

```ts
tasks.reduce((sum, task) => sum + (task.minutes ?? 0), 0)
```

`reduce` walks through a list and keeps one running total. `?? 0` means "if it is empty, use 0".

`addUp` does the same per group: per person, per work, per department or per day.

We save **minutes, not hours**. Computers are bad at decimals (`0.1 + 0.2` is `0.30000000000000004`), but whole minutes always add up exactly.

## 3. A day is not a moment

A task starts at a moment, for example 11:30 pm. Which **day** was that? In India it is still today, but the server clock (UTC) says it is already tomorrow. `momentToISO()` always asks for the day in India.

## 4. The manager sees it live

- **Working now** lists the tasks with no `endedAt`, with a running clock.
- **Done today** lists today's ended tasks with time, progress and what was done.
- The menu refreshes the page when the manager comes back to the tab.

## 5. Excel and PDF

- **Download for Excel** (`reports/export/route.ts`) makes a CSV file: plain text with commas, one task per row. A text that starts with `=` would run as a formula in Excel, so we put a `'` in front.
- **Print or save as PDF** uses the browser's own print window. `@media print` in `globals.css` hides the menu and buttons.

## 6. Running it every day

| Task | How |
|---|---|
| Add a colleague | People, "Add a person" |
| Someone forgot their password | People, "Set a new password" |
| Someone leaves | People, "Switch off". Their tasks stay |
| Put new code live | `bash /var/www/afzal-mgmt/deploy/update.sh` on the server |
| Keep a backup | Save the database |

## 7. Try it yourself

1. End a task of 1 hour 30 minutes. Find it on your dashboard, in My report and in the manager's report.
2. Open `/reports?person=SOMEONE` as a developer. Whose report do you see, and which line decides that?

<details>
<summary>Answers</summary>

2. Your own. In `reports/page.tsx`, a developer's `personId` is always `user.id`; the address is ignored.

</details>
