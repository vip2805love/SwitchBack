import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { BookingRow } from "@/components/bookings/BookingRow";
import { CapacityBar } from "@/components/ui/CapacityBar";
import { ErrorState } from "@/components/ui/FeedbackStates";
import { getBookings, getTours, tourImagePath } from "@/lib/api";
import { formatEUR, tourDateLabelWithYear } from "@/lib/format";
import type { BookingListResponse, Tour } from "@/lib/types";

// Reuses BookingRow for this tour's bookings - clicking one opens the drawer.
export default async function TourDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const tours = await getTours();
  const tour = tours.find((t) => t.id === id);
  if (!tour) notFound();

  let tourBookings: BookingListResponse | null = null;
  try {
    tourBookings = await getBookings({ tour: id, sort: "newest", page: 1 });
  } catch {
    tourBookings = null;
  }

  const durationDays =
    Math.round(
      (Date.parse(tour.endDate) - Date.parse(tour.startDate)) / 86_400_000,
    ) + 1;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/tours"
          className="inline-flex items-center gap-2 text-sm font-semibold text-ink underline-offset-4 hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          All tours
        </Link>
        <Link
          href={`/bookings/new?tour=${tour.id}`}
          className="inline-flex items-center gap-2 rounded-xl bg-pine-950 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-pine-900"
        >
          + New booking
        </Link>
      </div>

      <section aria-label={`${tour.name} overview`} className="relative overflow-hidden rounded-2xl">
        <Image
          src={tourImagePath(tour.id)}
          alt=""
          width={1536}
          height={864}
          priority
          className="h-56 w-full object-cover sm:h-72 lg:h-80"
          sizes="100vw"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-pine-950/85 via-pine-950/10 to-transparent" />
        <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-7">
          <span className="mb-auto inline-flex w-fit rounded-full bg-lime-accent px-3 py-1 text-[11px] font-bold tracking-wider text-pine-950 uppercase">
            {tour.surface} cycling
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{tour.name}</h1>
          <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-white/90">
            <span className="inline-flex items-center gap-1.5">
              <MapPin aria-hidden="true" className="h-4 w-4" />
              {tour.base}, {tour.country}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays aria-hidden="true" className="h-4 w-4" />
              {tourDateLabelWithYear(tour)}
            </span>
          </p>
        </div>
      </section>

      <TourStats tour={tour} durationDays={durationDays} />

      <section aria-labelledby="tour-bookings-heading" className="mt-8">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="tour-bookings-heading" className="text-xl font-bold tracking-tight text-ink">
            Tour bookings{tourBookings ? ` (${tourBookings.total})` : ""}
          </h2>
          <Link
            href={`/bookings?tour=${tour.id}`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink underline-offset-4 hover:underline"
          >
            View all bookings
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>

        <div className="overflow-hidden rounded-2xl border border-line bg-card">
          {tourBookings === null ? (
            <ErrorState
              title="Couldn't load tour bookings"
              description="Check your connection, then open the bookings manager to try again."
            />
          ) : tourBookings.items.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">
              No bookings for {tour.name} yet.
            </p>
          ) : (
            <>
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
                {tourBookings.items.map((booking) => (
                  <li key={booking.id}>
                    <BookingRow booking={booking} tour={tour} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

function TourStats({ tour, durationDays }: { tour: Tour; durationDays: number }) {
  const stats: Array<{ label: string; value: string }> = [
    { label: "Distance", value: `${tour.distanceKm.toLocaleString("en-GB")} km` },
    { label: "Ascent", value: `${tour.ascentM.toLocaleString("en-GB")} m` },
    { label: "Duration", value: `${durationDays} ${durationDays === 1 ? "day" : "days"}` },
    { label: "Per rider", value: formatEUR(tour.priceEUR) },
  ];

  return (
    <section
      aria-label="Tour facts"
      className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 rounded-2xl border border-line bg-card p-5 sm:p-6 md:grid-cols-[1fr_1fr_1fr_1fr_1.6fr] md:items-center"
    >
      {stats.map((stat) => (
        <div key={stat.label}>
          <p className="text-sm text-muted">{stat.label}</p>
          <p className="mt-1 text-xl font-bold whitespace-nowrap text-ink">{stat.value}</p>
        </div>
      ))}
      <div className="col-span-2 md:col-span-1">
        <CapacityBar reserved={tour.reserved} capacity={tour.capacity} remaining={tour.remaining} />
      </div>
    </section>
  );
}
