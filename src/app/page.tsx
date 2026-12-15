// This file is the home page. The folder "app" + file "page.tsx" = the URL "/".
import Link from "next/link";
import { Logo } from "@/components/logo";

// Plain data: the path every request takes, in order.
const steps = [
  {
    title: "Request",
    text: "A department describes the work through a personal link.",
  },
  {
    title: "Approve",
    text: "The manager decides what gets done, and in which order.",
  },
  {
    title: "Build",
    text: "The developer does the work and logs progress every day.",
  },
  {
    title: "Verify",
    text: "The manager checks the result and closes the request.",
  },
];

// A React component is a function that returns what to show on the screen.
export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-8">
      <header className="flex items-center justify-between">
        <Logo />
        <Link href="/login" className="btn btn-quiet">
          Log in
        </Link>
      </header>

      <div className="my-auto py-16">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Every software request, in one clear line.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted">
          From the first idea to finished work, everyone can see what is being
          built, what comes next and what is done.
        </p>

        <ol className="mt-14 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* .map() turns each step object into one list item. */}
          {steps.map((step, index) => (
            <li key={step.title} className="border-t-2 border-accent pt-4">
              <h2 className="font-semibold">
                <span className="mr-2 text-accent tabular-nums">
                  {index + 1}
                </span>
                {step.title}
              </h2>
              <p className="mt-1.5 text-sm text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>

      <p className="border-t border-line pt-5 text-sm text-muted">
        Need something built? Ask the development team for your request link.
      </p>
    </main>
  );
}
