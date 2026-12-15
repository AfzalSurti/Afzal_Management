# Lesson 6: Daily work, messages and reports

After this lesson you can explain how hours get from the daily log into the reports.

## 1. The daily log

`src/app/(staff)/calendar/` has one page for both roles. Developers write their own work; managers only read.

The address decides what you see: `/calendar?month=2026-12&day=2026-12-15`. So "Back" works, and you can send someone a link to a day.

`monthDays` in `src/lib/dates.ts` makes the list of days, starting on a Monday. The page draws one box for each.

The rules are in `saveLog` in `actions.ts`:

- not in the future, and at most 7 days back
- only your own tasks
- at most 24 hours in one day

## 2. Two small choices that prevent bugs

**We save minutes, not hours.** Computers are bad at decimals: `0.1 + 0.2` gives `0.30000000000000004`. Whole minutes always add up.

**A day is not a moment.** "15 December" is the same everywhere, but 15 December, 1:00 am in India is still 14 December in London. The server could think it is yesterday, so `todayISO()` always asks for the day in India.

## 3. Messages

Both sides write in the same place: the requester through the link, the team on the request page. A **question** sets `awaitingReply`, so everyone sees that work waits for an answer. The requester's reply clears it.

Notes for the team never go to the requester's page. The server doesn't send them, so they are not even hidden in the HTML.

## 4. Notifications

`src/lib/notify.ts` has three functions: `notifyUsers`, `notifyManagers` and `emailRequester`. They save a row for the app and, if email is set up, also send an email. If an email fails, the work is still saved.

`src/instrumentation.ts` runs once when the app starts. It starts a check that looks every hour for deadlines that are close or have passed. Each reminder is sent only once, because the request remembers it (`dueSoonSentAt`, `overdueSentAt`).

## 5. Reports

`src/lib/reports.ts` reads the rows and adds them up:

```ts
logs.reduce((sum, log) => sum + log.minutes, 0)
```

`reduce` walks through a list and keeps one running total.

- **Download for Excel** makes a CSV file: plain text with commas. A title that starts with `=` would run as a formula in Excel, and requesters write the titles. So we put a `'` in front of it.
- **Print or save as PDF** uses the browser's own print window. `@media print` in `globals.css` hides the menu and buttons.

## 6. Running it every day

| Task | How |
|---|---|
| Add a colleague | People, "Add a person" |
| Someone forgot their password | People, "Set a new password" |
| Someone leaves | People, "Switch off". Their work history stays |
| Put new code live | `bash /var/www/afzal-mgmt/deploy/update.sh` on the server |
| Keep a backup | Save the database **and** the `uploads` folder |

## 7. Try it yourself

1. Log 1.5 hours today. Find the same time in "My contributions", and as the manager in "Reports".
2. Change `EDIT_DAYS` in `calendar/actions.ts` to 3. The form still shows for a day 5 days ago. Why, and is the data safe?

<details>
<summary>Answers</summary>

2. The page has its own check for showing the form (`canWrite`). The data is safe, because the server action refuses to save it.

</details>
