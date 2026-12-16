import Image from "next/image";
import { CalendarDays } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDateTimeUTC, formatEUR, tourDateLabelWithYear } from "@/lib/format";
import { tourImagePath } from "@/lib/api";
import type { Booking, Tour } from "@/lib/types";

// Just renders the booking + tour it's given. Fetching and the
// sheet around it are handled by the parent.
export function BookingDetailsContent({
  booking,
  tour,
}: {
  booking: Booking;
  tour: Tour | undefined;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-sm text-muted">{booking.id}</span>
        <StatusBadge status={booking.status} />
      </div>

      {tour ? (
        <div className="relative mt-4 overflow-hidden rounded-xl">
          <Image
            src={tourImagePath(tour.id)}
            alt=""
            width={756}
            height={312}
            className="h-44 w-full object-cover"
            sizes="480px"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-pine-950/80 to-transparent" />
          <div className="absolute right-0 bottom-0 left-0 p-4">
            <h3 className="text-xl font-bold text-white">{tour.name}</h3>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-white/90">
              <CalendarDays aria-hidden="true" className="h-4 w-4" />
              {tourDateLabelWithYear(tour)}
            </p>
          </div>
        </div>
      ) : null}

      <h3 className="mt-6 mb-3 text-base font-bold text-ink">Lead guest</h3>
      <div className="flex items-center gap-3">
        <Avatar name={booking.name} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink">{booking.name}</p>
          <a
            href={`mailto:${booking.email}`}
            className="block truncate text-sm text-muted underline-offset-2 hover:underline"
          >
            {booking.email}
          </a>
        </div>
      </div>

      <dl className="mt-6 space-y-3 text-sm">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted">Booked on</dt>
          <dd className="font-medium text-ink">{formatDateTimeUTC(booking.createdAt)}</dd>
        </div>
        {tour ? (
          <>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-muted">Meeting point</dt>
              <dd className="font-medium text-ink">
                {tour.base}, {tour.country}
              </dd>
            </div>
          </>
        ) : null}
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-muted">Riders</dt>
          <dd className="font-medium text-ink">{booking.riders}</dd>
        </div>
        {tour ? (
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-muted">Price per rider</dt>
            <dd className="font-medium text-ink">{formatEUR(tour.priceEUR)}</dd>
          </div>
        ) : null}
      </dl>

      <div className="mt-5 flex items-baseline justify-between gap-4 border-t border-line pt-4">
        <span className="text-sm font-bold text-ink">Total</span>
        <span className="text-2xl font-bold text-ink">{formatEUR(booking.totalEUR)}</span>
      </div>
    </div>
  );
}
