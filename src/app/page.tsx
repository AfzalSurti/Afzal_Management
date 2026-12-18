// This file is the home page. The folder "app" + file "page.tsx" = the URL "/".
import Link from "next/link";
import { Logo } from "@/components/logo";

// Plain data: the four steps of the work, in order.
const steps = [
  {
    title: "Add the work",
    text: "Who needs it, for which department, and in how many days.",
  },
  {
    title: "Start a task",
    text: "Choose the work and start. A clock counts the time.",
  },
  {
    title: "End the task",
    text: "Write what you did and how far the work is.",
  },
  {
    title: "See the report",
    text: "You and your manager see the time and progress of every work.",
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
          Every work, every task, every hour.
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted">
          Write down what people ask for and the time you spend on it. Your
          manager sees the progress without asking.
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
        For the development team. Ask your manager for an account.
      </p>
    </main>
  );
}
