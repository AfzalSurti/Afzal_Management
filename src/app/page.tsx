// This file is the home page. The folder "app" + file "page.tsx" = the URL "/".

import Link from "next/link";

// Plain data: one object per type of user in our system.
const roles = [
  {
    name: "Requester",
    job: "Opens a personal link and fills in the work request.",
  },
  {
    name: "Manager",
    job: "Approves requests, sets priority and order, and closes finished work.",
  },
  {
    name: "Developer",
    job: "Creates links, does the work, and logs progress every day.",
  },
];

// A React component is a function that returns what to show on the screen.
export default function HomePage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16">
      <h1 className="text-3xl font-semibold">Work Request Management</h1>
      <p className="mt-3 text-lg opacity-75">
        One place to request, approve, build and track software work.
      </p>

      <ul className="mt-10 grid gap-4 sm:grid-cols-3">
        {/* .map() turns each role object into one card. */}
        {roles.map((role) => (
          <li
            key={role.name}
            className="rounded-lg border border-gray-400/40 p-5"
          >
            <h2 className="font-semibold">{role.name}</h2>
            <p className="mt-2 text-sm opacity-75">{role.job}</p>
          </li>
        ))}
      </ul>

      <Link
        href="/login"
        className="mt-10 inline-block rounded-md bg-blue-700 px-4 py-2 font-medium text-white hover:bg-blue-800"
      >
        Log in
      </Link>
    </main>
  );
}
