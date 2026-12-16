import { notFound } from "next/navigation";
import { ApiRequestError, getBooking, getTours } from "./api";
import type { Booking, Tour } from "./types";

// Shared by the booking page and its intercepted drawer twin.
// A real 404 becomes notFound(); anything else bubbles to error.tsx.
export async function getBookingDetail(
  id: string,
): Promise<{ booking: Booking; tour: Tour | undefined }> {
  try {
    const [booking, tours] = await Promise.all([getBooking(id), getTours()]);
    return { booking, tour: tours.find((t) => t.id === booking.tourId) };
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) {
      notFound();
    }
    throw error;
  }
}
