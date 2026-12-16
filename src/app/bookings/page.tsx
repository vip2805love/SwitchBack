import { Suspense } from "react";
import { BookingsExplorer } from "@/components/bookings/BookingsExplorer";
import { BookingRowsSkeleton } from "@/components/ui/FeedbackStates";
import { PageHeading } from "@/components/layout/PageHeading";
import { getBookings, getTours } from "@/lib/api";
import { parseBookingsQuery } from "@/lib/bookings-query";
import type { BookingListResponse, Tour } from "@/lib/types";

// Server fetches the first paint for whatever's in the URL, so shared
// and reloaded links work straight away. The explorer takes over after
// that. If the first fetch fails we pass the error down instead of
// throwing to error.tsx, so its Try again button can retry in place.
export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") params.set(key, value);
    else if (Array.isArray(value) && value[0]) params.set(key, value[0]);
  }
  const query = parseBookingsQuery(params);
  const createdId = typeof raw.created === "string" ? raw.created : null;

  const [toursResult, bookingsResult] = await Promise.allSettled([
    getTours(),
    getBookings(query),
  ]);

  const tours: readonly Tour[] = toursResult.status === "fulfilled" ? toursResult.value : [];
  let initialData: BookingListResponse | null = null;
  let initialError: string | null = null;
  if (bookingsResult.status === "fulfilled") {
    initialData = bookingsResult.value;
  } else {
    initialError =
      bookingsResult.reason instanceof Error
        ? bookingsResult.reason.message
        : "Could not load bookings. Try again.";
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <PageHeading title="Bookings">
        <p className="mt-1 text-sm text-muted">Manage guests across all six tours.</p>
      </PageHeading>

      {/* useSearchParams (in the explorer) needs a Suspense boundary. */}
      <Suspense
        fallback={
          <div className="overflow-hidden rounded-2xl border border-line bg-card" aria-busy="true">
            <BookingRowsSkeleton rows={8} />
          </div>
        }
      >
        <BookingsExplorer
          tours={tours}
          initialData={initialData}
          initialError={initialError}
          createdId={createdId}
        />
      </Suspense>
    </main>
  );
}
