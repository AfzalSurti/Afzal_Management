# Build Plan – Phase by Phase

Companion to [REQUIREMENTS.md](REQUIREMENTS.md). Each phase ends with something working that can be shown to the manager.

**Status, 18 December 2026:** after trying the full version, we chose a much simpler design: developers add **works** themselves (person, department, mobile, description, days needed) and log **tasks** on them (start, end, what was done, progress). Request links, approvals, task order, messages and emails were removed. The plan below is kept as history. The full version is commit `4bd7cce` in Git.

## Tech stack (proposed)

| Layer | Choice | Why |
|---|---|---|
| App framework | **Next.js (React) + TypeScript** | Frontend and backend in one project, easy to deploy |
| Database | **PostgreSQL** | Reliable, free, handles reports well |
| ORM | **Prisma** | Type-safe DB access, migrations |
| Auth | **Auth.js (NextAuth)** – email + password | Role-based sessions; can add company SSO later |
| UI | **Tailwind CSS + shadcn/ui** | Fast, clean, consistent screens |
| Calendar | **FullCalendar** | Month/week views for daily logs |
| Drag & drop | **dnd-kit** | Manager task ordering |
| File uploads | Local disk (later S3/company storage) | Simple to start |
| Email | Nodemailer (SMTP) – Phase 3 | Works with company mail server |

## Working assumptions (until manager answers open questions)

- One link = one request.
- Requesters stay link-only (no login).
- Single developer for now, but "assigned developer" field exists so more can be added.
- Requester can edit only while status is *Submitted* or *Info Needed*.
- Developer can edit daily logs up to 7 days back.
- In-app notifications first; email in Phase 3.

---

## Phase 0 – Project setup (≈ 2–3 days)

**Goal:** empty but running app with login.

- Create Next.js + TypeScript project, Tailwind, shadcn/ui, ESLint/Prettier.
- Set up PostgreSQL + Prisma; `.env` config.
- Base layout: sidebar + top bar, separate menus for Manager and Developer.
- Seed script: 1 manager, 1 developer, sample departments.

**Done when:** manager and developer can log in and see their own (empty) dashboards; wrong role cannot open the other's pages.

---

## Phase 1 – Core pipeline (≈ 2–3 weeks)

**Goal:** link → request → manager approval → ordered task in developer list.

### Modules
M1 Auth & users · M2 Link generator · M3 Request form · M4 Manager review · M5 Developer task board

### Database tables
`User`, `Department`, `RequestLink`, `Request`, `Attachment`, `Remark`, `ActivityLog` (basic)

### Screens
| Role | Screen | Main features |
|---|---|---|
| Manager | Users & Departments | Add/deactivate developers, manage departments |
| Developer | Create Link | Name + department → unique link, copy button |
| Developer | My Links | List with status: Unused / Submitted / Disabled |
| Requester | Request Form (`/r/[token]`) | Pre-filled name/dept, all form fields, attachments, submit |
| Requester | Request Status (`/r/[token]`) | After submit: ref no., status, manager remark if sent back |
| Manager | Requests Inbox | New requests, filters (dept, priority, date) |
| Manager | Request Detail | Approve / Reject / Send back; set final priority, deadline, remark, developer |
| Manager | Task Order Board | Drag-and-drop to set task numbers 1, 2, 3… |
| Developer | My Tasks | List sorted by task number; priority, deadline, status; overdue highlight |
| Developer | Task Detail | Request info, manager remark, developer fields (notes, estimate, stack), status change |

### Key rules
- Link token is random and unguessable; disabled link shows "link inactive".
- Rejecting or sending back requires a remark.
- Developer can set: In Progress, On Hold, Completed.
- Every status/priority change saved in ActivityLog.

**Done when:** a full request goes from link to "In Progress" in the developer's list, in the order the manager set.

---

## Phase 2 – Daily work & closure (≈ 1.5–2 weeks)

**Goal:** developer logs daily work on a calendar; manager verifies and closes.

### Modules
M6 Daily log & calendar · M8 Verification & closure

### Database tables
`DailyLog` (+ completion fields on `Request`)

### Screens
| Role | Screen | Main features |
|---|---|---|
| Developer | Add Daily Log | Date, select task, what I did, hours; several entries per day |
| Developer | My Calendar | Month/week view; click a day to see/edit entries |
| Developer | My Contributions | Per task: total hours, all entries, first/last worked date |
| Developer | Mark Complete | Completion note required |
| Manager | Team Calendar | All developers' logs (read-only), filter by developer/task |
| Manager | Pending Verification | Completed tasks with note, logs, total hours |
| Manager | Verify | Close, or Reopen with remark → back to developer |

**Done when:** developer logs work for several days, marks task complete, manager reopens once with remark, developer fixes, manager closes; calendar and contribution totals are correct.

---

## Phase 3 – Communication & notifications (≈ 1.5 weeks)

**Goal:** developer and requester talk inside the task; everyone gets notified.

### Modules
M7 Queries & updates · M9 Notifications

### Database tables
`Message`, `Notification`

### Screens / features
| Role | Feature |
|---|---|
| Developer | Thread on Task Detail: post **Query** or **Update** |
| Requester | Same link shows thread; reply to queries |
| Manager | Read all threads |
| All logged-in | Notification bell with unread count; notification list |
| Requester | Email for: approved/rejected/sent back, new query, update, closed (if email given) |
| System | Deadline reminders: 2 days before + overdue (daily scheduled job) |

**Done when:** query → requester reply → developer sees it, with notifications and emails for every event in REQUIREMENTS §8.

---

## Phase 4 – Dashboards, reports & polish (≈ 1.5 weeks)

**Goal:** manager and developer see the numbers; app ready for real use.

### Modules
M10 Dashboards & reports · M11 Activity history (full timeline)

### Features
- **Manager dashboard:** new, in progress, overdue, pending verification, closed this month.
- **Developer dashboard:** today's tasks, next in queue, hours this week, open queries.
- Reports: requests per department, avg completion time, on-time vs late, hours per task/developer.
- Export to Excel / PDF.
- Full activity timeline on each task.
- Polish: mobile-friendly layout, empty states, error pages, input validation review.
- Deployment to company server/cloud, backups, user guide.

**Done when:** manager can answer "what's pending, what's late, which department asks most" from the dashboard, and the app runs in production.

---

## Timeline summary

| Phase | Duration (approx.) | Demo to manager |
|---|---|---|
| 0 – Setup | 2–3 days | Login + role dashboards |
| 1 – Core pipeline | 2–3 weeks | Link → request → approve → ordered task |
| 2 – Daily work & closure | 1.5–2 weeks | Calendar, logs, verify & close |
| 3 – Communication | 1.5 weeks | Queries, updates, notifications |
| 4 – Reports & launch | 1.5 weeks | Dashboards, exports, go-live |
| **Total** | **≈ 7–9 weeks** | |
