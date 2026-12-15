import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { getCurrentUser } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage() {
  if (await getCurrentUser()) redirect("/dashboard"); // already logged in

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-12">
      <Link href="/" className="mb-8">
        <Logo />
      </Link>
      <div className="card p-6">
        <h1 className="text-xl font-semibold">Log in</h1>
        <p className="mt-1 text-sm text-muted">For managers and developers.</p>
        <LoginForm />
      </div>
      <p className="mt-5 text-sm text-muted">
        Forgot your password? Ask your manager to set a new one. Sent a request?
        Open the link you were given to follow it.
      </p>
    </main>
  );
}
