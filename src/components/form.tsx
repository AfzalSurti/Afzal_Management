"use client"; // forms react to typing and clicking, so they run in the browser

import {
  createContext,
  startTransition,
  useActionState,
  useContext,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import type { FormAction, FormState } from "@/lib/form";

const MAX_UPLOAD = 10 * 1024 * 1024;

const FormContext = createContext<{ state: FormState; pending: boolean }>({
  state: {},
  pending: false,
});

// A form that calls a server action, shows its answer, and keeps what the
// person typed when something is wrong.
export function ActionForm({
  action,
  children,
  className = "space-y-5",
  resetOnSuccess = false,
}: {
  action: FormAction;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [clientError, setClientError] = useState<string>();
  const [state, run, pending] = useActionState<FormState, FormData>(
    async (previous, formData) => {
      const next = await action(previous, formData);
      if (next.ok && resetOnSuccess) formRef.current?.reset();
      return next;
    },
    {},
  );
  const error = clientError ?? state.error;

  return (
    <FormContext value={{ state, pending }}>
      <form
        ref={formRef}
        className={className}
        action={run}
        onSubmit={(event) => {
          // React empties a form after its action. We send it ourselves
          // instead, so nobody loses a long text because of one mistake.
          event.preventDefault();
          if (pending) return; // ignore a double click
          const submitter = (event.nativeEvent as SubmitEvent).submitter;
          const data = new FormData(event.currentTarget, submitter);
          const size = data
            .getAll("files")
            .reduce(
              (sum, file) => sum + (file instanceof File ? file.size : 0),
              0,
            );
          if (size > MAX_UPLOAD) {
            setClientError("The files together are larger than 10 MB.");
            return;
          }
          setClientError(undefined);
          startTransition(() => run(data));
        }}
      >
        {children}
        <div aria-live="polite" className="empty:hidden">
          {error && (
            <p className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
              {error}
            </p>
          )}
          {!error && state.ok && !pending && (
            <p className="rounded-md bg-good-soft px-3 py-2 text-sm text-good">
              {state.ok}
            </p>
          )}
        </div>
      </form>
    </FormContext>
  );
}

type FieldProps = {
  label: string;
  name: string;
  hint?: string;
  optional?: boolean;
};

function FieldShell({
  label,
  name,
  hint,
  optional,
  children,
}: FieldProps & {
  children: (props: {
    id: string;
    name: string;
    required: boolean;
    className: string;
    "aria-invalid": boolean;
    "aria-describedby": string;
  }) => ReactNode;
}) {
  const id = useId();
  const problem = useContext(FormContext).state.fields?.[name];
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}{" "}
        {optional && <span className="font-normal text-muted">(optional)</span>}
      </label>
      {children({
        id,
        name,
        required: !optional,
        className: `input ${problem ? "border-bad" : ""}`,
        "aria-invalid": Boolean(problem),
        "aria-describedby": `${id}-help`,
      })}
      <p id={`${id}-help`} className="mt-1 text-sm text-muted empty:hidden">
        {problem ? <span className="text-bad">{problem}</span> : hint}
      </p>
    </div>
  );
}

export function TextField({
  label,
  name,
  hint,
  optional,
  ...rest
}: FieldProps & Omit<ComponentProps<"input">, "name">) {
  return (
    <FieldShell {...{ label, name, hint, optional }}>
      {(props) => <input {...rest} {...props} />}
    </FieldShell>
  );
}

export function TextArea({
  label,
  name,
  hint,
  optional,
  ...rest
}: FieldProps & Omit<ComponentProps<"textarea">, "name">) {
  return (
    <FieldShell {...{ label, name, hint, optional }}>
      {(props) => <textarea rows={4} {...rest} {...props} />}
    </FieldShell>
  );
}

export function SelectField({
  label,
  name,
  hint,
  optional,
  options,
  placeholder,
  ...rest
}: FieldProps &
  Omit<ComponentProps<"select">, "name"> & {
    options: { value: string; label: string }[];
    placeholder?: string;
  }) {
  return (
    <FieldShell {...{ label, name, hint, optional }}>
      {(props) => (
        <select {...rest} {...props}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </FieldShell>
  );
}

export function SubmitButton({
  children,
  look = "primary",
  small,
  confirm,
  name,
  value,
}: {
  children: ReactNode;
  look?: "primary" | "quiet" | "danger";
  small?: boolean;
  confirm?: string; // question to ask before doing something serious
  name?: string;
  value?: string;
}) {
  const { pending } = useContext(FormContext);
  return (
    <button
      name={name}
      value={value}
      disabled={pending}
      className={`btn btn-${look} ${small ? "btn-small" : ""}`}
      onClick={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      {pending ? "Please wait…" : children}
    </button>
  );
}
