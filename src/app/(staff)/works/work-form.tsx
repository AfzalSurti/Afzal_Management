import {
  ActionForm,
  SubmitButton,
  TextArea,
  TextField,
} from "@/components/form";
import type { FormAction } from "@/lib/form";

// Used twice: to add a new work and to change an old one.
export function WorkForm({
  action,
  departments,
  work,
}: {
  action: FormAction;
  departments: string[];
  work?: {
    id: string;
    personName: string;
    department: string;
    mobile: string | null;
    title: string;
    description: string;
    days: number;
  };
}) {
  return (
    <ActionForm action={action} resetOnSuccess={!work} className="space-y-4">
      {work && <input type="hidden" name="id" value={work.id} />}
      <TextField
        label="Person's name"
        name="personName"
        maxLength={100}
        autoComplete="off"
        defaultValue={work?.personName}
      />
      {/* A datalist gives suggestions, but any other text can be typed. */}
      <TextField
        label="Department"
        name="department"
        maxLength={80}
        list="departments"
        autoComplete="off"
        placeholder="Choose or type"
        defaultValue={work?.department}
      />
      <datalist id="departments">
        {departments.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      <TextField
        label="Mobile number"
        name="mobile"
        type="tel"
        maxLength={20}
        autoComplete="off"
        optional
        defaultValue={work?.mobile ?? ""}
      />
      <TextField
        label="Name of the work"
        name="title"
        maxLength={150}
        autoComplete="off"
        defaultValue={work?.title}
      />
      <TextArea
        label="Description"
        name="description"
        rows={3}
        maxLength={5000}
        defaultValue={work?.description}
      />
      <TextField
        label="Needed in how many days?"
        name="days"
        type="number"
        min={1}
        max={730}
        step={1}
        defaultValue={work?.days}
      />
      <SubmitButton>{work ? "Save changes" : "Add work"}</SubmitButton>
    </ActionForm>
  );
}
