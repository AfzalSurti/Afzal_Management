import type { Metadata } from "next";
import { ActionForm, SubmitButton, TextField } from "@/components/form";
import { Card, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { changePassword } from "./actions";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="Your account" intro={`${user.name}, ${user.email}`} />
      <Card title="Change your password" className="max-w-md">
        <ActionForm action={changePassword} resetOnSuccess>
          <TextField
            label="Current password"
            name="current"
            type="password"
            autoComplete="current-password"
          />
          <TextField
            label="New password"
            name="password"
            type="password"
            autoComplete="new-password"
            hint="At least 10 characters."
          />
          <TextField
            label="New password again"
            name="repeat"
            type="password"
            autoComplete="new-password"
          />
          <SubmitButton>Change password</SubmitButton>
        </ActionForm>
      </Card>
    </>
  );
}
