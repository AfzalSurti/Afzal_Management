import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold">We can&apos;t find that page</h1>
      <p className="mt-2 text-muted">
        The address may be wrong, or you may not have access to it.
      </p>
      <Link href="/" className="btn btn-primary mt-6">
        Go to the start page
      </Link>
    </main>
  );
}
