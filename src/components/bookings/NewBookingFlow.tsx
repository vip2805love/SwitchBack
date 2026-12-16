"use client";

import { useRouter } from "next/navigation";
import { NewBookingForm } from "./NewBookingForm";
import { Sheet } from "@/components/layout/Sheet";
import type { Booking, Tour } from "@/lib/types";

// Same form, two hosts: drawer (close = back) or its own page
// (close = bookings list). Success goes to the unfiltered list with
// ?created=<id> so the confirmation banner shows.
export function NewBookingFlow({
  tours,
  mode,
  initialTourId,
}: {
  tours: readonly Tour[];
  mode: "drawer" | "page";
  initialTourId?: string;
}) {
  const router = useRouter();

  function handleSuccess(booking: Booking) {
    const target = `/bookings?created=${encodeURIComponent(booking.id)}`;
    if (mode === "drawer") {
      // router.push/replace from the drawer doesn't close the modal in
      // Next 15.5 (tested in Chrome - it just sits there). Hard nav
      // always works, costs one reload. Revisit if Next fixes this.
      window.location.assign(target);
    } else {
      router.push(target);
    }
  }

  function handleCancel() {
    if (mode === "drawer") {
      router.back();
    } else {
      router.push("/bookings");
    }
  }

  const form = (
    <NewBookingForm
      initialTours={tours}
      initialTourId={initialTourId}
      onSuccess={handleSuccess}
      onCancel={handleCancel}
    />
  );

  if (mode === "drawer") {
    return (
      <Sheet title="New booking" onClose={handleCancel} openerSelector='a[href^="/bookings/new"]'>
        {form}
      </Sheet>
    );
  }

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="mb-6 text-3xl font-bold tracking-tight text-ink">New booking</h1>
      <div className="rounded-2xl border border-line bg-card p-5 sm:p-6">{form}</div>
    </main>
  );
}
