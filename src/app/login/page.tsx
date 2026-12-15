import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard"); // already logged in

  return (
    <main className="mx-auto w-full max-w-sm px-6 py-20">
      <h1 className="text-2xl font-semibold">Log in</h1>
      <p className="mt-2 text-sm opacity-75">
        For managers and developers. Requesters use the link they were sent.
      </p>
      <LoginForm />
    </main>
  );
}
