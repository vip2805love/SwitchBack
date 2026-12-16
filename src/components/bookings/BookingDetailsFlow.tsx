"use client";

import { useRouter } from "next/navigation";
import { BookingDetailsContent } from "./BookingDetailsContent";
import { Sheet } from "@/components/layout/Sheet";
import type { Booking, Tour } from "@/lib/types";

// Drawer: back() restores the list underneath, focus goes back to the row.
// Page: Done just goes to /bookings.
export function BookingDetailsFlow({
  booking,
  tour,
  mode,
}: {
  booking: Booking;
  tour: Tour | undefined;
  mode: "drawer" | "page";
}) {
  const router = useRouter();

  function handleClose() {
    if (mode === "drawer") router.back();
    else router.push("/bookings");
  }

  const content = <BookingDetailsContent booking={booking} tour={tour} />;
  const doneButton = (
    <button
      type="button"
      onClick={handleClose}
      className="w-full rounded-xl bg-pine-950 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-pine-900"
    >
      Done
    </button>
  );

  if (mode === "drawer") {
    return (
      <Sheet
        title="Booking details"
        onClose={handleClose}
        footer={doneButton}
        openerSelector={`[data-booking-row="${booking.id}"]`}
      >
        {content}
      </Sheet>
    );
  }

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="mb-6 text-3xl font-bold tracking-tight text-ink">Booking details</h1>
      <div className="rounded-2xl border border-line bg-card p-5 sm:p-6">
        {content}
        <div className="mt-6">{doneButton}</div>
      </div>
    </main>
  );
}
