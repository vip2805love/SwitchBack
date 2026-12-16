import Link from "next/link";
import { Compass } from "lucide-react";

/** Unknown booking IDs, tour IDs and paths land here. */
export default function NotFoundPage() {
  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col items-center px-4 py-20 text-center sm:px-6 lg:px-8">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-line-soft text-pine-800">
        <Compass aria-hidden="true" className="h-6 w-6" />
      </span>
      <h1 className="text-2xl font-bold tracking-tight text-ink">Page not found</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        That page, booking or tour does not exist in the Switchback workspace.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl bg-pine-950 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pine-900"
        >
          Go to overview
        </Link>
        <Link
          href="/bookings"
          className="rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-page"
        >
          View bookings
        </Link>
      </div>
    </main>
  );
}
