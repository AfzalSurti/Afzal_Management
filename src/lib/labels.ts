// Human words and colours for the values stored in the database.
import type {
  MessageKind,
  Priority,
  RequestStatus,
  WorkType,
} from "@/generated/prisma/enums";

export type Tone = "neutral" | "info" | "warn" | "good" | "bad";

export const STATUS: Record<RequestStatus, { label: string; tone: Tone }> = {
  SUBMITTED: { label: "New", tone: "info" },
  INFO_NEEDED: { label: "Info needed", tone: "warn" },
  REJECTED: { label: "Rejected", tone: "bad" },
  APPROVED: { label: "To do", tone: "neutral" },
  IN_PROGRESS: { label: "In progress", tone: "info" },
  ON_HOLD: { label: "On hold", tone: "warn" },
  COMPLETED: { label: "To verify", tone: "info" },
  REOPENED: { label: "Reopened", tone: "bad" },
  CLOSED: { label: "Closed", tone: "good" },
};

// Requesters see friendlier words than the team does.
export const REQUESTER_STATUS: Record<RequestStatus, string> = {
  SUBMITTED: "Waiting for review",
  INFO_NEEDED: "We need more details from you",
  REJECTED: "Not approved",
  APPROVED: "Approved, waiting to start",
  IN_PROGRESS: "Work in progress",
  ON_HOLD: "Paused",
  COMPLETED: "Built, final check",
  REOPENED: "Being corrected",
  CLOSED: "Finished",
};

export const PRIORITY: Record<Priority, { label: string; tone: Tone }> = {
  LOW: { label: "Low", tone: "neutral" },
  MEDIUM: { label: "Medium", tone: "info" },
  HIGH: { label: "High", tone: "warn" },
  CRITICAL: { label: "Critical", tone: "bad" },
};

export const WORK_TYPE: Record<WorkType, string> = {
  NEW_SOFTWARE: "New software",
  DASHBOARD: "Dashboard",
  REPORT: "Report",
  ENHANCEMENT: "Improve something existing",
  BUG_FIX: "Fix a problem",
  OTHER: "Other",
};

export const MESSAGE_KIND: Record<MessageKind, string> = {
  QUERY: "Question",
  UPDATE: "Update",
  REPLY: "Reply",
};

// Statuses that count as work in the developer's queue.
export const QUEUE_STATUSES: RequestStatus[] = [
  "APPROVED",
  "IN_PROGRESS",
  "ON_HOLD",
  "REOPENED",
];

// Nobody can write messages on these any more.
export const FINISHED_STATUSES: RequestStatus[] = ["REJECTED", "CLOSED"];

export function refNo(request: { number: number; submittedAt: Date }) {
  const year = request.submittedAt.getUTCFullYear();
  return `REQ-${year}-${String(request.number).padStart(4, "0")}`;
}

export function toOptions<K extends string>(
  labels: Record<K, string | { label: string }>,
) {
  return (Object.keys(labels) as K[]).map((value) => {
    const entry = labels[value];
    return { value, label: typeof entry === "string" ? entry : entry.label };
  });
}
