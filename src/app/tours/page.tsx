import { TourCard } from "@/components/tours/TourCard";
import { PageHeading } from "@/components/layout/PageHeading";
import { getTours } from "@/lib/api";

// Server component. Failures bubble to error.tsx.
export default async function ToursPage() {
  const tours = await getTours();
  const nextTourId = tours[0]?.id;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <PageHeading title="Tours">
        <p className="mt-1 text-sm text-muted">
          {tours.length} upcoming {tours.length === 1 ? "departure" : "departures"}
        </p>
      </PageHeading>

      <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {tours.map((tour) => (
          <li key={tour.id}>
            <TourCard tour={tour} isNext={tour.id === nextTourId} />
          </li>
        ))}
      </ul>
    </main>
  );
}
