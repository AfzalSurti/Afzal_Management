# Lesson 5: How a request travels

After this lesson you can follow one request through the code, from the personal link to "Closed".

## 1. The path

```
Link -> New -> To do -> In progress -> To verify -> Closed
         |                  |              |
         |               On hold       Reopened (back to the developer)
         |
         +-> Info needed (back to the requester)
         +-> Rejected
```

A request always has exactly one **status**. The names people see are in `src/lib/labels.ts`. Requesters see simpler words than the team.

## 2. Where the code is

| Step | Who | File |
|---|---|---|
| Make a link | Developer or manager | `src/app/(staff)/links/` |
| Fill in the form, follow progress | Requester | `src/app/r/[token]/` |
| Approve, reject, close | Manager | `src/app/(staff)/requests/[id]/` |
| Put tasks in order | Manager | `src/app/(staff)/order/` |
| Start, pause, complete | Developer | `src/app/(staff)/requests/[id]/` |

Most folders have the same two files:

- `page.tsx` reads from the database and shows it.
- `actions.ts` changes the database.

## 3. A link without a login

The requester has no password. The address has a **token**: 32 random characters that nobody can guess. Whoever has the link can open that one request, like a key. If a link goes to the wrong person, press "Switch off".

## 4. What happens when a form is sent

1. `ActionForm` (`src/components/form.tsx`) sends the fields to a server action.
2. `parseForm` (`src/lib/form.ts`) checks them against a **zod schema**: a description of what correct data looks like.
3. Something is wrong: the action returns a message for each field. The typed text stays.
4. Everything is fine: the action saves it, and `refresh()` shows the new data.

```ts
title: requiredText(150),
requestedDeadline: day,
```

Read it like a sentence: the title is required and has at most 150 characters; the deadline is a day.

The browser checks the form too, but only to be friendly. Anyone can go around the browser, so **the server check is the real one**.

## 5. The most important function: `moveRequest`

Every status change after sending goes through `moveRequest` in `src/lib/requests.ts`:

```ts
await moveRequest({ id, from: ["COMPLETED"], to: "CLOSED", ... });
```

It means: "close it, but only if it is still waiting for the final check." Why not simply write the new status?

- **Two people can click at the same time.** With `from`, the second click changes nothing and gets a clear message.
- **History can't be forgotten.** The function writes it every time.
- **A transaction** (`prisma.$transaction`) makes all steps succeed together, or none. We never get a new status without its history.

## 6. Who may see what: `visibleTo`

```ts
if (user.role === "MANAGER") return {};
return { OR: [{ assignedToId: user.id }, { link: { createdById: user.id } }] };
```

This is a piece of a database search. A manager has no limit. A developer finds tasks assigned to them or requests from their own links. For anything else the page says "not found", so nobody even learns that it exists.

## 7. Drag and drop

`queue-list.tsx` uses **dnd-kit**. `useOptimistic` shows the new order at once, before the server answers; if saving fails, the list goes back. On a keyboard: focus the dots, press Space, use the arrows, press Space again.

## 8. Files

`src/lib/uploads.ts` allows five files per request, 10 MB together, and only known types. The files are in the `uploads` folder, which the web can't reach directly. Each download goes through a route that checks permission first.

## 9. Try it yourself

1. Make a link, open it in a private window and send a request. Then approve it as the manager.
2. Open the same request in two tabs as the manager. Approve it in one, then in the other. What happens?
3. In `labels.ts`, change the label of `ON_HOLD` to "Paused". How many places changed?

<details>
<summary>Answers</summary>

2. The second tab gets a message, because the request is no longer in a status that can be approved.
3. Every place that shows the status, because they all read that one file.

</details>
