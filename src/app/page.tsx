import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ActivityChart } from "@/components/overview/ActivityChart";
import { NextTourHero } from "@/components/overview/NextTourHero";
import { BookingRow } from "@/components/bookings/BookingRow";
import { PageHeading } from "@/components/layout/PageHeading";
import { getOverview, getTours } from "@/lib/api";
import { summariseActivity } from "@/lib/activity";
import { formatLongDate, greetingForHourUTC } from "@/lib/format";
import type { OverviewDay } from "@/lib/types";

// Server-rendered on purpose so first paint already has real data.
// If the API is down this throws to error.tsx and Try again re-runs it.
export default async function OverviewPage() {
  const [overview, tours] = await Promise.all([getOverview(), getTours()]);
  const summary = summariseActivity(overview.days);
  const tourById = new Map(tours.map((t) => [t.id, t]));

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <PageHeading title={`${greetingForHourUTC(overview.asOf)}, Luca`}>
        <p className="mt-1 text-sm text-muted">{formatLongDate(overview.asOf)}</p>
      </PageHeading>

      <div className="grid gap-5 lg:grid-cols-[1.9fr_1fr]">
        <NextTourHero tour={overview.nextTour} />
        <ActivityChart summary={summary} rangeLabel={activityRangeLabel(summary.lastWeek)} />
      </div>

      <section aria-labelledby="recent-heading" className="mt-8">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="recent-heading" className="text-xl font-bold tracking-tight text-ink">
            Recent bookings
          </h2>
          <Link
            href="/bookings"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline-offset-4 hover:underline"
          >
            View all bookings
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>

        <div className="overflow-hidden rounded-2xl border border-line bg-card">
          <div
            aria-hidden="true"
            className="hidden grid-cols-[2.2fr_2fr_1.1fr_0.7fr_0.9fr_1.1fr_24px] items-center gap-3 border-b border-line-soft bg-page/60 px-5 py-3 text-xs font-semibold text-muted md:grid"
          >
            <span>Lead guest</span>
            <span>Tour</span>
            <span>Booked on</span>
            <span>Riders</span>
            <span>Total</span>
            <span>Status</span>
            <span />
          </div>
          <ul className="divide-y divide-line-soft">
            {overview.recent.map((booking, index) => (
              <li key={booking.id} className={index >= 3 ? "hidden md:block" : undefined}>
                {/* Desktop shows all five; mobile shows three (API.md). */}
                <BookingRow
                  booking={booking}
                  tour={tourById.get(booking.tourId)}
                  hideOnMobile={index >= 3}
                />
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}

function activityRangeLabel(days: OverviewDay[]): string {
  const first = days[0];
  const last = days[days.length - 1];
  if (!first || !last) return "";
  const fmt = (iso: string) =>
    new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(
      new Date(`${iso}T00:00:00Z`),
    );
  return `${fmt(first.date)} – ${fmt(last.date)}`;
}
