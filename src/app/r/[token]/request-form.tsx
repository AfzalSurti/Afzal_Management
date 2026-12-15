import {
  ActionForm,
  SelectField,
  SubmitButton,
  TextArea,
  TextField,
} from "@/components/form";
import type { WorkRequest } from "@/generated/prisma/client";
import { dayToISO, todayISO } from "@/lib/dates";
import { PRIORITY, toOptions, WORK_TYPE } from "@/lib/labels";
import { submitRequest } from "./actions";

// Used twice: empty for a new request, and filled in when changing one.
export function RequestForm({
  token,
  request,
  email,
}: {
  token: string;
  request?: WorkRequest;
  email?: string | null;
}) {
  return (
    // .bind() fixes the first argument, so the action knows which link this is.
    <ActionForm action={submitRequest.bind(null, token)} className="space-y-8">
      <section className="space-y-5">
        <h2 className="text-lg font-semibold">The work</h2>
        <TextField
          label="Short title"
          name="title"
          maxLength={150}
          placeholder="Example: Monthly sales dashboard"
          defaultValue={request?.title}
        />
        <SelectField
          label="Type of work"
          name="workType"
          placeholder="Choose…"
          options={toOptions(WORK_TYPE)}
          defaultValue={request?.workType ?? ""}
        />
        <TextArea
          label="What do you need?"
          name="description"
          rows={5}
          maxLength={5000}
          placeholder="Describe it as you would to a new colleague."
          defaultValue={request?.description}
        />
        <TextArea
          label="What problem does it solve?"
          name="objective"
          rows={3}
          maxLength={3000}
          placeholder="Example: We spend two days every month joining Excel files."
          defaultValue={request?.objective}
        />
        <TextArea
          label="What must it do?"
          name="features"
          rows={5}
          maxLength={5000}
          hint="Write one point per line."
          placeholder={
            "Show sales by region\nExport to Excel\nUpdate every morning"
          }
          defaultValue={request?.features.join("\n")}
        />
      </section>

      <section className="space-y-5 border-t border-line pt-7">
        <h2 className="text-lg font-semibold">Timing</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="When do you need it?"
            name="requestedDeadline"
            type="date"
            min={todayISO()}
            defaultValue={request && dayToISO(request.requestedDeadline)}
          />
          <SelectField
            label="How important is it?"
            name="requestedPriority"
            options={toOptions(PRIORITY)}
            defaultValue={request?.requestedPriority ?? "MEDIUM"}
            hint="The manager decides the final priority."
          />
        </div>
        <TextArea
          label="Why this date or priority?"
          name="urgencyReason"
          rows={2}
          maxLength={1000}
          optional
          defaultValue={request?.urgencyReason ?? ""}
        />
      </section>

      <section className="space-y-5 border-t border-line pt-7">
        <h2 className="text-lg font-semibold">Helpful details</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Who will use it?"
            name="expectedUsers"
            maxLength={300}
            optional
            placeholder="Example: 6 people in Accounts"
            defaultValue={request?.expectedUsers ?? ""}
          />
          <TextField
            label="Where is the data now?"
            name="dataSource"
            maxLength={300}
            optional
            placeholder="Example: Excel files, Tally"
            defaultValue={request?.dataSource ?? ""}
          />
          <TextField
            label="Your email"
            name="contactEmail"
            type="email"
            optional
            defaultValue={request?.contactEmail ?? email ?? ""}
          />
          <TextField
            label="Your phone"
            name="contactPhone"
            type="tel"
            maxLength={30}
            optional
            defaultValue={request?.contactPhone ?? ""}
          />
        </div>
        <TextField
          label={request ? "Add more files" : "Files"}
          name="files"
          type="file"
          multiple
          optional
          accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.png,.jpg,.jpeg,.webp,.zip"
          hint="Samples or screenshots help a lot. Up to 5 files, 10 MB together."
        />
      </section>

      <SubmitButton>{request ? "Send changes" : "Send request"}</SubmitButton>
    </ActionForm>
  );
}
