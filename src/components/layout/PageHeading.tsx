import Link from "next/link";
import { Plus } from "lucide-react";
import type { ReactNode } from "react";

// Plain link on purpose: in-app it opens the drawer, hard load = full page.
export function PageHeading({
  title,
  children,
  hideNewBooking = false,
}: {
  title: string;
  children?: ReactNode;
  hideNewBooking?: boolean;
}) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>
        {children}
      </div>
      {hideNewBooking ? null : (
        <Link
          href="/bookings/new"
          aria-label="New booking"
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-pine-950 p-3 text-sm font-semibold text-white transition-colors hover:bg-pine-900 sm:rounded-xl sm:px-4 sm:py-3"
        >
          <Plus aria-hidden="true" className="h-5 w-5 sm:h-4 sm:w-4" />
          <span className="hidden sm:inline">New booking</span>
        </Link>
      )}
    </div>
  );
}
