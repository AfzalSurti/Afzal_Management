import type { Metadata } from "next";
import Link from "next/link";
import {
  Deadline,
  Empty,
  PageHeader,
  PriorityBadge,
  StatusBadge,
} from "@/components/ui";
import type { Prisma } from "@/generated/prisma/client";
import { Priority } from "@/generated/prisma/enums";
import { formatMoment } from "@/lib/dates";
import { one } from "@/lib/form";
import { PRIORITY, QUEUE_STATUSES, refNo, toOptions } from "@/lib/labels";
import { prisma } from "@/lib/prisma";
import { overdueWhere } from "@/lib/requests";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Requests" };

const PAGE_SIZE = 25;

const VIEWS: Record<
  string,
  { label: string; where: () => Prisma.WorkRequestWhereInput }
> = {
  new: { label: "New", where: () => ({ status: "SUBMITTED" }) },
  verify: { label: "To verify", where: () => ({ status: "COMPLETED" }) },
  active: {
    label: "In work",
    where: () => ({ status: { in: QUEUE_STATUSES } }),
  },
  late: { label: "Late", where: overdueWhere },
  info: { label: "Info needed", where: () => ({ status: "INFO_NEEDED" }) },
  done: {
    label: "Finished",
    where: () => ({ status: { in: ["CLOSED", "REJECTED"] } }),
  },
  all: { label: "All", where: () => ({}) },
};

export default async function RequestsPage({
  searchParams,
}: PageProps<"/requests">) {
  await requireRole("MANAGER");
  const params = await searchParams;
  const view = VIEWS[one(params.view) ?? ""] ? one(params.view)! : "new";
  const q = (one(params.q) ?? "").trim().slice(0, 100);
  const departmentId = one(params.department) ?? "";
  const priority = Priority[(one(params.priority) ?? "") as Priority];
  const page = Math.max(1, Math.trunc(Number(one(params.page))) || 1);

  const where: Prisma.WorkRequestWhereInput = {
    AND: [
      VIEWS[view].where(),
      departmentId ? { link: { departmentId } } : {},
      // After approval the manager's priority counts, before it the requester's.
      priority
        ? {
            OR: [
              { finalPriority: priority },
              { finalPriority: null, requestedPriority: priority },
            ],
          }
        : {},
      q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { link: { requesterName: { contains: q, mode: "insensitive" } } },
              // "REQ-2026-0012" or "12" both find number 12.
              ...(/^(REQ-\d{4}-)?\d{1,8}$/i.test(q)
                ? [{ number: Number(q.split("-").pop()) }]
                : []),
            ],
          }
        : {},
    ],
  };

  const [requests, total, departments] = await Promise.all([
    prisma.workRequest.findMany({
      where,
      include: {
        link: { include: { department: true } },
        assignedTo: { select: { name: true } },
      },
      orderBy: {
        submittedAt: view === "done" || view === "all" ? "desc" : "asc",
      },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.workRequest.count({ where }),
    prisma.department.findMany({ orderBy: { name: "asc" } }),
  ]);
  const pages = Math.ceil(total / PAGE_SIZE);

  // Builds an address that keeps the current filters.
  const address = (changes: Record<string, string>) =>
    `/requests?${new URLSearchParams(
      Object.entries({
        view,
        q,
        department: departmentId,
        priority: priority ?? "",
        ...changes,
      }).filter(([, value]) => value),
    )}`;

  return (
    <>
      <PageHeader
        title="Requests"
        intro="Review new requests, follow the work and check what is finished."
      />

      <nav
        aria-label="Filter by status"
        className="mb-4 flex gap-1 overflow-x-auto overflow-y-hidden [scrollbar-width:none] border-b border-line"
      >
        {Object.entries(VIEWS).map(([key, { label }]) => (
          <Link
            key={key}
            href={address({ view: key })}
            aria-current={key === view ? "page" : undefined}
            className={`border-b-2 px-3 py-2.5 text-sm whitespace-nowrap ${
              key === view
                ? "border-accent font-semibold text-accent"
                : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {label}
          </Link>
        ))}
      </nav>

      {/* A normal GET form: it only changes the address, so results can be shared. */}
      <form
        key={`${q}|${departmentId}|${priority}`}
        className="mb-5 flex flex-wrap items-end gap-3"
      >
        <input type="hidden" name="view" value={view} />
        <label className="grow text-sm font-medium sm:max-w-xs">
          Search
          <input
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Title, person or number"
            className="input"
          />
        </label>
        <label className="text-sm font-medium">
          Department
          <select
            name="department"
            defaultValue={departmentId}
            className="input"
          >
            <option value="">All</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          Priority
          <select
            name="priority"
            defaultValue={priority ?? ""}
            className="input"
          >
            <option value="">All</option>
            {toOptions(PRIORITY).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn-quiet">Apply</button>
      </form>

      {requests.length === 0 ? (
        <Empty title={view === "new" ? "No new requests" : "Nothing here"}>
          {q || departmentId || priority
            ? "Try other filters."
            : "Requests appear here when they reach this stage."}
        </Empty>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Request</th>
                <th>From</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Deadline</th>
                <th>Developer</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <td className="min-w-56">
                    <Link href={`/requests/${request.id}`} className="link">
                      {request.title}
                    </Link>
                    <span className="block text-xs text-muted">
                      {refNo(request)} · {formatMoment(request.submittedAt)}
                    </span>
                  </td>
                  <td>
                    {request.link.requesterName}
                    <span className="block text-xs text-muted">
                      {request.link.department.name}
                    </span>
                  </td>
                  <td>
                    <StatusBadge status={request.status} />
                  </td>
                  <td>
                    <PriorityBadge
                      priority={
                        request.finalPriority ?? request.requestedPriority
                      }
                    />
                  </td>
                  <td>
                    <Deadline
                      date={request.finalDeadline ?? request.requestedDeadline}
                      open={
                        !["CLOSED", "REJECTED", "COMPLETED"].includes(
                          request.status,
                        )
                      }
                    />
                  </td>
                  <td className="whitespace-nowrap">
                    {request.assignedTo?.name ?? "Not assigned"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="text-muted">
            Page {page} of {pages}
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={address({ page: String(page - 1) })}
                className="btn btn-quiet btn-small"
              >
                Previous
              </Link>
            )}
            {page < pages && (
              <Link
                href={address({ page: String(page + 1) })}
                className="btn btn-quiet btn-small"
              >
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </>
  );
}
