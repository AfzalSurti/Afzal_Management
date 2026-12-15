import type { Metadata } from "next";
import Link from "next/link";
import { CopyLinkButton } from "@/components/copy-button";
import {
  ActionForm,
  SelectField,
  SubmitButton,
  TextField,
} from "@/components/form";
import { Badge, Card, Empty, PageHeader, StatusBadge } from "@/components/ui";
import { formatDay, formatMoment, isoToDay, todayISO } from "@/lib/dates";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { createLink, toggleLink } from "./actions";

export const metadata: Metadata = { title: "Request links" };

export default async function LinksPage() {
  const user = await requireUser();
  const [departments, links] = await Promise.all([
    prisma.department.findMany({ orderBy: { name: "asc" } }),
    prisma.requestLink.findMany({
      where: user.role === "MANAGER" ? {} : { createdById: user.id },
      include: {
        department: true,
        request: true,
        createdBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
  ]);
  const today = isoToDay(todayISO());

  return (
    <>
      <PageHeader
        title="Request links"
        intro="Make a personal link for each person who needs work done. They fill in the form there and follow progress on the same link."
      />

      <Card title="New link" className="mb-8">
        <ActionForm action={createLink} resetOnSuccess className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <TextField
              label="Person's name"
              name="requesterName"
              maxLength={100}
            />
            <SelectField
              label="Department"
              name="departmentId"
              placeholder="Choose…"
              options={departments.map((d) => ({ value: d.id, label: d.name }))}
            />
            <TextField
              label="Email"
              name="contactEmail"
              type="email"
              optional
            />
            <TextField
              label="Last day to fill in"
              name="expiresAt"
              type="date"
              min={todayISO()}
              optional
            />
          </div>
          <SubmitButton>Create link</SubmitButton>
        </ActionForm>
      </Card>

      {links.length === 0 ? (
        <Empty title="No links yet">
          Create the first one with the form above.
        </Empty>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Person</th>
                <th>Request</th>
                <th>Status</th>
                <th>Created</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {links.map((link) => {
                const expired =
                  !link.request && link.expiresAt && link.expiresAt < today;
                return (
                  <tr key={link.id}>
                    <td>
                      <span className="font-medium">{link.requesterName}</span>
                      <span className="block text-muted">
                        {link.department.name}
                      </span>
                    </td>
                    <td className="min-w-48">
                      {link.request ? (
                        <Link
                          href={`/requests/${link.request.id}`}
                          className="link"
                        >
                          {link.request.title}
                        </Link>
                      ) : (
                        <span className="text-muted">Not filled in yet</span>
                      )}
                    </td>
                    <td>
                      {link.disabledAt ? (
                        <Badge tone="bad">Switched off</Badge>
                      ) : link.request ? (
                        <StatusBadge status={link.request.status} />
                      ) : expired ? (
                        <Badge tone="warn">Expired</Badge>
                      ) : (
                        <Badge tone="neutral">Waiting</Badge>
                      )}
                      {!link.request && link.expiresAt && (
                        <span className="mt-1 block text-xs text-muted">
                          Until {formatDay(link.expiresAt)}
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-muted">
                      {formatMoment(link.createdAt)}
                      {user.role === "MANAGER" && (
                        <span className="block text-xs">
                          {link.createdBy.name}
                        </span>
                      )}
                    </td>
                    <td>
                      <div className="flex justify-end gap-2">
                        {!link.disabledAt && (
                          <CopyLinkButton path={`/r/${link.token}`} />
                        )}
                        <ActionForm action={toggleLink} className="">
                          <input type="hidden" name="id" value={link.id} />
                          <SubmitButton
                            look={link.disabledAt ? "quiet" : "danger"}
                            small
                          >
                            {link.disabledAt ? "Switch on" : "Switch off"}
                          </SubmitButton>
                        </ActionForm>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
