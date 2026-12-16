import { BookingRowsSkeleton } from "@/components/ui/FeedbackStates";

/** Bookings route loading state (frame 09). */
export default function BookingsLoading() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8" aria-busy="true">
      <span className="sr-only">Loading bookings…</span>
      <div aria-hidden="true">
        <div className="skeleton-bar mb-2 h-9 w-48 rounded-lg bg-line-soft" />
        <div className="skeleton-bar mb-6 h-4 w-64 rounded bg-line-soft" />
        <div className="skeleton-bar mb-5 h-10 w-full rounded-xl bg-line-soft" />
        <div className="overflow-hidden rounded-2xl border border-line bg-card">
          <BookingRowsSkeleton rows={8} />
        </div>
      </div>
    </main>
  );
}
