"use client"; // this component runs in the browser, because it reacts to the user

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  // state   = what the server action returned last time
  // action  = what the form calls on submit
  // pending = true while we wait for the server
  const [state, action, pending] = useActionState<LoginState, FormData>(
    login,
    {},
  );

  return (
    <form action={action} className="mt-6 space-y-5">
      <label className="block text-sm font-medium">
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={state.email}
          required
          className="input"
        />
      </label>

      <label className="block text-sm font-medium">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className="input"
        />
      </label>

      {state.error && (
        <p
          role="alert"
          className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad"
        >
          {state.error}
        </p>
      )}

      <button disabled={pending} className="btn btn-primary w-full">
        {pending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
