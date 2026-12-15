# Work Request Management System – Requirements (Draft for Manager Review)

**Prepared by:** Developer · **Date:** 2026-12-15 · **Status:** Draft, pending manager approval

---

## 1. Purpose and scope

The system replaces informal requests (calls, chats, walk-ins) with one tracked pipeline:
a department raises a software request through a link, the manager approves and prioritises it,
the developer builds it and logs daily progress, and the manager verifies and closes it.

**In scope (v1):** request intake by link, manager review and prioritisation, developer task board,
daily work log + calendar, query/update threads with the requester, completion and closure, reports.

**Out of scope (v1):** code hosting, billing, integrations with Jira/Slack (only basic email notifications).

---

## 2. User roles (accounts)

| Role | Login? | Who | One-line job |
|---|---|---|---|
| Requester | No – uses a personal link | Any employee/department needing software | Raises the request, answers queries |
| Manager | Yes | Developer's manager | Approves, prioritises, orders, verifies, closes |
| Developer | Yes | Me (and future team members) | Creates links, builds, logs daily work, communicates |

### 2.1 Requester (department user)
- Opens the link the developer shared (name + department already filled in).
- Fills the request: work title, full description, requirements, deadline, suggested priority, attachments.
- Tracks request status through the same link.
- Answers developer queries and reads progress updates.
- (Optional) Confirms the delivered work is acceptable.

### 2.2 Manager
- Reviews every new request: **Approve / Reject / Send back for more info**.
- Sets final priority, confirms or changes deadline, adds remarks for the developer.
- Orders approved tasks with a **task number (1, 2, 3…)** = order of work.
- Assigns task to a developer (needed once the team has more than one developer).
- Monitors progress, daily logs and the calendar.
- Verifies work marked complete: **Close** it, or **Reopen with remark**.
- Views reports (workload, delays, requests per department).

### 2.3 Developer
- Generates a request link for a person (name + department) and shares it.
- Fills developer-only fields on a request (technical notes, estimate, tech stack).
- Works tasks in the manager's order and moves them through statuses.
- Writes a **daily log**: select task → what I did today → hours spent. Logs show on a calendar.
- Asks the requester questions and posts progress updates per task.
- Marks a task **Complete** with a completion note.
- Has a personal record of daily contributions across all tasks.

---

## 3. End-to-end workflow

```
 REQUESTER                    DEVELOPER                         MANAGER
 ─────────                    ─────────                         ───────
                       (1) Create link
                           (name + department)
                               │ share link
 (2) Open link  ◄──────────────┘
     Fill request form
     Submit ──────────────────────────────────────────────►  (3) Review request
                                                                 ├─ Reject ──► requester notified
     ◄──────────── Need more info (remark) ──────────────────────┤
     Edit & resubmit ─────────────────────────────────────►      │
                                                                 └─ Approve:
                                                                    set priority, deadline,
                                                                    remark, task number,
                                                                    assign developer
                       (4) Task appears in   ◄──────────────────────┘
                           "My Tasks" (ordered)
                           Start work → In Progress
                           Daily log → Calendar ─────────────►  (monitors logs/calendar)
 (5) Receives query ◄───── Ask query / post update
     Reply ──────────────► (sees reply)
                           (6) Mark Complete ──────────────►  (7) Verify
                                                                 ├─ Reopen + remark ──► back to developer (4)
 (8) Notified: Done  ◄───────────────────────────────────────────┴─ Close task
```

---

## 4. Task status lifecycle

| # | Status | Set by | Meaning | Next possible status |
|---|---|---|---|---|
| 1 | Submitted | System (requester submits) | Waiting for manager review | Approved, Rejected, Info Needed |
| 2 | Info Needed | Manager | Requester must add details | Submitted (after resubmit) |
| 3 | Rejected | Manager | Will not be done (remark required) | — (final) |
| 4 | Approved / To Do | Manager | In developer queue with task number | In Progress |
| 5 | In Progress | Developer | Work started | On Hold, Completed |
| 6 | On Hold | Developer / Manager | Blocked (e.g., waiting for requester reply) | In Progress |
| 7 | Completed | Developer | Developer says work is done | Closed, Reopened |
| 8 | Reopened | Manager | Not accepted, remark given | In Progress |
| 9 | Closed | Manager | Verified and finished | — (final) |

---

## 5. Modules and features

### M1. Authentication & User Management
- Login / logout for Manager and Developer (email + password).
- Roles: `MANAGER`, `DEVELOPER` (role-based access on every page/API).
- Manager can add/deactivate developer accounts.
- Department master list (add/edit departments).
- Forgot / reset password.

### M2. Request Link Generator (Developer)
- Form: requester name, department, (optional) email/phone.
- Generates a unique, secure link (random token), e.g. `/request/9f3a…`.
- Copy link button; list of all links created with status (Unused / Submitted / Expired).
- Optional expiry date; option to disable a link.
- One link = one request (decision needed – see open questions).

### M3. Request Form (Requester – public via link)
- Name + department pre-filled and locked.
- Fields from section 7 (title, description, requirements, deadline, priority, attachments).
- Developer-only placeholder section (hidden from requester).
- Submit → confirmation screen with tracking reference (e.g., `REQ-2026-0012`).
- Same link later shows: status, manager remarks meant for requester, query thread, updates.

### M4. Manager Review & Prioritisation
- Inbox of new requests (filter by department, date, priority).
- Request detail view: all fields + attachments + developer notes.
- Actions: Approve, Reject (remark required), Send back for info (remark required).
- On approve: final priority, final deadline, remark for developer, assign developer.
- **Task ordering board**: drag-and-drop list to set task numbers 1, 2, 3…
- Change priority/order anytime later.

### M5. Developer Task Board
- "My Tasks" list sorted by manager's task number, showing priority, deadline, status.
- Kanban view (To Do / In Progress / On Hold / Completed) – optional.
- Task detail: request info, manager remarks, developer notes, activity history.
- Fill developer fields: estimate (hours/days), tech stack, technical notes.
- Change status (In Progress, On Hold, Completed with completion note).
- Overdue and near-deadline highlighting.

### M6. Daily Work Log & Calendar
- Add entry: date, select task, description of today's work, hours spent.
- Multiple entries per day (different tasks).
- Calendar view (month/week): each day shows tasks worked on and hours.
- "My contributions" view: per task – total hours, all log entries, date range.
- Entries also appear in the task's activity history.
- Manager sees all developers' logs and calendars (read-only).
- Edit window for own entries (e.g., same day or 7 days – decision needed).

### M7. Communication (Queries & Updates)
- Per-task thread between developer and requester.
- Developer can post a **Query** (needs answer) or an **Update** (info only).
- Requester replies through their link.
- Unanswered queries highlighted; task can auto-move to On Hold while waiting (optional).
- Manager can read all threads.

### M8. Verification & Closure (Manager)
- "Pending verification" list of Completed tasks.
- View completion note, logs, total hours, threads.
- Close task, or Reopen with remark (goes back to developer).
- Requester notified when closed.

### M9. Notifications
- In-app notification bell for Manager and Developer.
- Email to requester (if email provided) for key events.
- See section 8 for the event list.

### M10. Dashboards & Reports
- **Manager dashboard:** new requests count, in-progress, overdue, pending verification, closed this month.
- **Developer dashboard:** today's tasks, next in queue, hours logged this week, open queries.
- Reports: requests per department, average completion time, on-time vs late, hours per task/developer.
- Export to Excel/PDF.

### M11. Audit / Activity History
- Every status change, remark, priority change and edit is recorded with user + timestamp.
- Shown as a timeline on each task.

---

## 6. Permissions matrix

| Action | Requester (link) | Developer | Manager |
|---|:---:|:---:|:---:|
| Create request link | – | ✔ | ✔ |
| Submit / edit own request (before approval) | ✔ | – | – |
| View own request status | ✔ | ✔ | ✔ |
| Fill developer-only fields | – | ✔ | ✔ (view) |
| Approve / reject / send back | – | – | ✔ |
| Set final priority, deadline, task number | – | – | ✔ |
| Assign developer | – | – | ✔ |
| Change status to In Progress / On Hold / Completed | – | ✔ | ✔ |
| Add daily log | – | ✔ | – |
| View all daily logs / calendar | – | Own only | ✔ All |
| Ask query / post update | – | ✔ | ✔ |
| Reply to query | ✔ | ✔ | ✔ |
| Close or reopen task | – | – | ✔ |
| Manage users & departments | – | – | ✔ |
| View reports | – | Own | ✔ All |

---

## 7. Request form fields

| Field | Filled by | Type | Required |
|---|---|---|---|
| Requester name | Developer (via link) | Text, locked | Yes |
| Department | Developer (via link) | Dropdown, locked | Yes |
| Requester email / phone | Requester | Text | Recommended |
| Work title | Requester | Text (max 150) | Yes |
| Type of work | Requester | Dropdown: New software / Dashboard / Report / Enhancement / Bug fix / Other | Yes |
| Full description | Requester | Long text | Yes |
| Objective / problem it solves | Requester | Long text | Yes |
| Key features / requirements | Requester | List (add rows) | Yes |
| Expected users (who will use it) | Requester | Text | No |
| Data source / existing system | Requester | Text | No |
| Expected deadline | Requester | Date | Yes |
| Suggested priority | Requester | Low / Medium / High / Critical | Yes |
| Reason for deadline/priority | Requester | Text | No |
| Attachments (samples, Excel, screenshots) | Requester | Files (limit e.g. 10 MB each) | No |
| **Developer section (hidden from requester)** | | | |
| Technical notes | Developer | Long text | No |
| Estimated effort | Developer | Number + unit (hours/days) | No |
| Tech stack / tools | Developer | Text | No |
| **Manager section** | | | |
| Final priority | Manager | Low / Medium / High / Critical | On approve |
| Final deadline | Manager | Date | On approve |
| Task number (order) | Manager | Number | On approve |
| Assigned developer | Manager | Dropdown | On approve |
| Remark | Manager | Long text | On reject / send back |

---

## 8. Notifications

| Event | Requester | Developer | Manager |
|---|:---:|:---:|:---:|
| New request submitted | Confirmation | ✔ | ✔ |
| Request sent back for info | ✔ | ✔ | – |
| Request approved / rejected | ✔ | ✔ | – |
| Task order / priority changed | – | ✔ | – |
| New query from developer | ✔ | – | – |
| Requester replied | – | ✔ | – |
| Progress update posted | ✔ | – | – |
| Task marked Completed | – | – | ✔ |
| Task reopened | – | ✔ | – |
| Task closed | ✔ | ✔ | – |
| Deadline in 2 days / overdue | – | ✔ | ✔ |

---

## 9. Core data entities

| Entity | Key fields |
|---|---|
| User | id, name, email, password_hash, role (MANAGER/DEVELOPER), active |
| Department | id, name |
| RequestLink | id, token, requester_name, department_id, contact, created_by, expires_at, status |
| Request / Task | id, ref_no, link_id, title, type, description, objective, requirements, deadline_requested, priority_requested, status, final_priority, final_deadline, task_number, assigned_to, dev_notes, estimate, created_at |
| Attachment | id, request_id, file_name, file_path, uploaded_by |
| Remark | id, request_id, author_id, text, type (approve/reject/info/reopen) |
| Message | id, request_id, author (developer/requester/manager), kind (QUERY/UPDATE/REPLY), text, created_at |
| DailyLog | id, developer_id, request_id, date, description, hours |
| Notification | id, user_id or requester contact, event, request_id, read |
| ActivityLog | id, request_id, user, action, old_value, new_value, timestamp |

---

## 10. Open questions for manager

1. Can one link be used for multiple requests, or one link = one request?
2. Should requesters get a login later, or stay link-only?
3. Will there be more than one developer (needs "assign developer")?
4. Can a requester edit the request after submitting but before approval?
5. Does the requester need to confirm/accept the work before manager closes it?
6. How long can a developer edit past daily logs (same day / 7 days / always)?
7. Notification channel: in-app only, or email too? Company SMTP available?
8. Hosting: company server (on-premise) or cloud? Any required tech stack?
9. Should the manager also be able to create request links?
10. Any company login (SSO / Microsoft / Google) to use instead of passwords?

---

## 11. Suggested build phases

| Phase | Modules | Outcome |
|---|---|---|
| 1 – Core pipeline | M1, M2, M3, M4, M5 | Link → request → manager approval → developer task list |
| 2 – Daily work | M6, M8 | Daily logs, calendar, completion and closure |
| 3 – Communication | M7, M9 | Queries/updates with requester, notifications |
| 4 – Insights | M10, M11 | Dashboards, reports, export, audit trail |
