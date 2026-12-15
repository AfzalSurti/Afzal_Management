"use server"; // these functions run on the server, even when a form calls them

import { AuthError } from "next-auth";
import { signIn, signOut } from "@/auth";

export type LoginState = { error?: string; email?: string };

export async function login(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");

  try {
    await signIn("credentials", {
      email,
      password: String(formData.get("password") ?? ""),
      redirectTo: "/dashboard",
    });
  } catch (error) {
    // One message for every case, so it never reveals which emails exist.
    if (error instanceof AuthError) {
      return {
        email,
        error:
          "Email or password is wrong. After 5 wrong tries, wait 15 minutes.",
      };
    }
    throw error; // a successful login redirects by throwing, so pass it on
  }
  return {};
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
