"use client"; // this component runs in the browser, because it reacts to the user

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

const inputStyle =
  "mt-1 w-full rounded-md border border-gray-500/60 bg-transparent px-3 py-2";

export function LoginForm() {
  // state   = what the server action returned last time
  // action  = what the form calls on submit
  // pending = true while we wait for the server
  const [state, action, pending] = useActionState<LoginState, FormData>(
    login,
    {},
  );

  return (
    <form action={action} className="mt-8 space-y-5">
      <label className="block text-sm font-medium">
        Email
        <input
          name="email"
          type="email"
          autoComplete="username"
          defaultValue={state.email}
          required
          className={inputStyle}
        />
      </label>

      <label className="block text-sm font-medium">
        Password
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputStyle}
        />
      </label>

      {state.error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-400">
          {state.error}
        </p>
      )}

      <button
        disabled={pending}
        className="w-full rounded-md bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800 disabled:opacity-60"
      >
        {pending ? "Logging in…" : "Log in"}
      </button>
    </form>
  );
}
