// The shape every form action returns to the screen.
import { z } from "zod";

export type FormState = {
  ok?: string; // success message
  error?: string; // problem with the whole form
  fields?: Record<string, string>; // problem with one field
};

export type FormAction = (
  previous: FormState,
  formData: FormData,
) => Promise<FormState>;

// Checks the form against a schema. Gives back clean data OR a FormState.
export function parseForm<T extends z.ZodType>(
  schema: T,
  formData: FormData,
):
  { data: z.infer<T>; problem?: never } | { data?: never; problem: FormState } {
  const result = schema.safeParse(Object.fromEntries(formData));
  if (result.success) return { data: result.data };

  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    fields[String(issue.path[0] ?? "form")] ??= issue.message;
  }
  return { problem: { error: "Please correct the marked fields.", fields } };
}

// Building blocks for schemas
export const requiredText = (max: number) =>
  z
    .string({ error: "Please fill this in." })
    .trim()
    .min(1, "Please fill this in.")
    .max(max, `Please keep this under ${max} characters.`);

export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Please keep this under ${max} characters.`)
    .optional()
    .transform((value) => value || null);

export const optionalEmail = z
  .union([z.literal(""), z.email("Please enter a valid email.").max(200)])
  .optional()
  .transform((value) => value || null);

export const day = z.iso.date("Please choose a date.");

export const newPassword = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(72, "Use at most 72 characters.");

// Address values can be missing or repeated (?a=1&a=2). Take one.
export const one = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;
