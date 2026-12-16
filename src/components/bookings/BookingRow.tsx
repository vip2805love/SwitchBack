import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatEUR, riderLabel, tourDateLabelWithYear } from "@/lib/format";
import { tourImagePath } from "@/lib/api";
import type { Booking, Tour } from "@/lib/types";

// Whole row is a link. Table-like grid on desktop, stacked card on mobile.
// Clicking opens the details drawer (full page on a hard load).
export interface BookingRowProps {
  booking: Booking;
  tour: Tour | undefined;
  // Overview recent list only shows 3 on mobile
  hideOnMobile?: boolean;
}

export function BookingRow({ booking, tour, hideOnMobile = false }: BookingRowProps) {
  const hiddenClass = hideOnMobile ? "hidden md:grid" : "grid";

  return (
    <Link
      href={`/bookings/${booking.id}`}
      data-booking-row={booking.id}
      aria-label={`View booking ${booking.id} for ${booking.name}`}
      className={`${hiddenClass} group grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-4 transition-colors hover:bg-page/70 sm:px-5 md:grid-cols-[2.2fr_2fr_1.1fr_0.7fr_0.9fr_1.1fr_24px] md:gap-y-0`}
    >
      {/* Lead guest — mobile: column 1 (truncates); desktop: column 1 */}
      <span className="flex min-w-0 items-center gap-3">
        <Avatar name={booking.name} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-semibold text-ink">{booking.name}</span>
          <span className="block font-mono text-xs text-muted">{booking.id}</span>
        </span>
      </span>

      {/* Mobile status — column 2 */}
      <span className="justify-self-end md:hidden">
        <StatusBadge status={booking.status} />
      </span>

      {/* Tour */}
      <span className="hidden min-w-0 items-center gap-3 md:flex">
        {tour ? (
          <>
            <Image
              src={tourImagePath(tour.id)}
              alt=""
              width={48}
              height={36}
              className="h-9 w-12 shrink-0 rounded-md object-cover"
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-ink">{tour.name}</span>
              <span className="block text-xs text-muted">
                {tourDateLabelWithYear(tour)}
              </span>
            </span>
          </>
        ) : (
          <span className="text-sm text-muted">{booking.tourId}</span>
        )}
      </span>

      {/* Booked on */}
      <span className="hidden text-sm text-muted md:block">
        {new Date(booking.createdAt).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        })}
      </span>

      <span className="hidden text-sm font-medium text-ink md:block">{booking.riders}</span>
      <span className="hidden text-sm font-semibold text-ink md:block">
        {formatEUR(booking.totalEUR)}
      </span>
      <span className="hidden md:block">
        <StatusBadge status={booking.status} />
      </span>

      {/* Mobile second line: tour + total/riders (frame 19) */}
      <span className="col-span-full flex items-center gap-3 md:hidden">
        {tour ? (
          <>
            <Image
              src={tourImagePath(tour.id)}
              alt=""
              width={48}
              height={36}
              className="h-9 w-12 shrink-0 rounded-md object-cover"
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-ink">{tour.name}</span>
              <span className="block text-xs text-muted">
                {tourDateLabelWithYear(tour)}
              </span>
            </span>
          </>
        ) : null}
        <span className="ml-auto text-right">
          <span className="block text-sm font-semibold text-ink">
            {formatEUR(booking.totalEUR)}
          </span>
          <span className="block text-xs text-muted">{riderLabel(booking.riders)}</span>
        </span>
      </span>

      <ChevronRight
        aria-hidden="true"
        className="hidden h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 md:block"
      />
    </Link>
  );
}
