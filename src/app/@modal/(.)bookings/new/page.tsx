import { NewBookingFlow } from "@/components/bookings/NewBookingFlow";
import { getTours } from "@/lib/api";

// Drawer version of the new-booking form. Refresh falls back to the page.
export default async function NewBookingModalPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const initialTourId = typeof raw.tour === "string" ? raw.tour : undefined;
  const tours = await getTours();
  return (
    <NewBookingFlow
      tours={tours}
      mode="drawer"
      {...(initialTourId ? { initialTourId } : {})}
    />
  );
}
