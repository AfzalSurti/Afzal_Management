import type { Metadata } from "next";
import {
  ActionForm,
  SelectField,
  SubmitButton,
  TextField,
} from "@/components/form";
import { Badge, Card, PageHeader } from "@/components/ui";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/session";
import {
  addDepartment,
  addUser,
  editDepartment,
  resetPassword,
  toggleUser,
} from "./actions";

export const metadata: Metadata = { title: "People" };

export default async function PeoplePage() {
  const manager = await requireRole("MANAGER");
  const [users, departments] = await Promise.all([
    prisma.user.findMany({
      orderBy: [{ active: "desc" }, { name: "asc" }],
      select: { id: true, name: true, email: true, role: true, active: true },
    }),
    prisma.department.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { links: true } } },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="People"
        intro="Who can log in, and which departments can ask for work."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <Card title="Team accounts">
          <ul className="divide-y divide-line">
            {users.map((user) => (
              <li key={user.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium">
                      {user.name}
                      <Badge
                        tone={user.role === "MANAGER" ? "info" : "neutral"}
                      >
                        {user.role === "MANAGER" ? "Manager" : "Developer"}
                      </Badge>
                      {!user.active && <Badge tone="bad">Switched off</Badge>}
                    </p>
                    <p className="text-sm break-all text-muted">{user.email}</p>
                  </div>
                  {user.id === manager.id ? (
                    <span className="text-sm text-muted">This is you</span>
                  ) : (
                    <ActionForm action={toggleUser} className="">
                      <input type="hidden" name="id" value={user.id} />
                      <SubmitButton
                        small
                        look={user.active ? "danger" : "quiet"}
                        confirm={
                          user.active
                            ? `Switch off ${user.name}? They are logged out at once.`
                            : undefined
                        }
                      >
                        {user.active ? "Switch off" : "Switch on"}
                      </SubmitButton>
                    </ActionForm>
                  )}
                </div>
                {user.id !== manager.id && (
                  <details className="mt-2 text-sm">
                    <summary className="w-fit text-accent">
                      Set a new password
                    </summary>
                    <ActionForm
                      action={resetPassword}
                      resetOnSuccess
                      className="mt-3 max-w-sm space-y-3"
                    >
                      <input type="hidden" name="id" value={user.id} />
                      <TextField
                        label="New password"
                        name="password"
                        type="password"
                        autoComplete="new-password"
                        hint="At least 10 characters."
                      />
                      <SubmitButton small look="quiet">
                        Save password
                      </SubmitButton>
                    </ActionForm>
                  </details>
                )}
              </li>
            ))}
          </ul>
        </Card>

        <div className="space-y-6">
          <Card title="Add a person">
            <ActionForm action={addUser} resetOnSuccess className="space-y-4">
              <TextField
                label="Name"
                name="name"
                maxLength={100}
                autoComplete="off"
              />
              <TextField
                label="Email"
                name="email"
                type="email"
                autoComplete="off"
              />
              <SelectField
                label="Role"
                name="role"
                options={[
                  { value: "DEVELOPER", label: "Developer" },
                  { value: "MANAGER", label: "Manager" },
                ]}
              />
              <TextField
                label="First password"
                name="password"
                type="password"
                autoComplete="new-password"
                hint="At least 10 characters. They can change it after logging in."
              />
              <SubmitButton>Add person</SubmitButton>
            </ActionForm>
          </Card>

          <Card title="Departments">
            <ul className="mb-5 space-y-3">
              {departments.map((department) => (
                <li key={department.id}>
                  <ActionForm action={editDepartment} className="space-y-2">
                    <input type="hidden" name="id" value={department.id} />
                    <div className="flex items-center gap-2">
                      <input
                        name="name"
                        aria-label={`Name of ${department.name}`}
                        defaultValue={department.name}
                        maxLength={80}
                        required
                        className="input mt-0 min-w-0"
                      />
                      <SubmitButton
                        small
                        look="quiet"
                        name="intent"
                        value="rename"
                      >
                        Save
                      </SubmitButton>
                      {department._count.links === 0 && (
                        <SubmitButton
                          small
                          look="danger"
                          name="intent"
                          value="delete"
                          confirm={`Delete ${department.name}?`}
                        >
                          Delete
                        </SubmitButton>
                      )}
                    </div>
                  </ActionForm>
                </li>
              ))}
            </ul>
            <ActionForm
              action={addDepartment}
              resetOnSuccess
              className="space-y-3"
            >
              <TextField label="New department" name="name" maxLength={80} />
              <SubmitButton look="quiet">Add department</SubmitButton>
            </ActionForm>
          </Card>
        </div>
      </div>
    </>
  );
}
