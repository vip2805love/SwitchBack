import { NewBookingFlow } from "@/components/bookings/NewBookingFlow";
import { getTours } from "@/lib/api";

// Full-page version, same deal as booking details. ?tour= preselects
// a tour when you arrive from its detail page.
export default async function NewBookingPage({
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
      mode="page"
      {...(initialTourId ? { initialTourId } : {})}
    />
  );
}
