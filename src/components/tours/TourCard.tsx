import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CapacityBar } from "@/components/ui/CapacityBar";
import { tourDateLabelWithYear } from "@/lib/format";
import { tourImagePath } from "@/lib/api";
import type { Tour } from "@/lib/types";

// Tour card for the gallery grid.
export function TourCard({ tour, isNext = false }: { tour: Tour; isNext?: boolean }) {
  return (
    <article className="group overflow-hidden rounded-2xl border border-line bg-card transition-shadow hover:shadow-md">
      <div className="relative">
        <Image
          src={tourImagePath(tour.id)}
          alt={`${tour.name} — ${tour.country}`}
          width={756}
          height={312}
          className="h-44 w-full object-cover"
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
        />
        <span className="absolute top-3 left-3 rounded-full bg-card px-2.5 py-1 text-[11px] font-bold tracking-wider text-pine-950 uppercase">
          {tour.surface}
        </span>
        {isNext ? (
          <span className="absolute top-3 right-3 rounded-full bg-lime-accent px-2.5 py-1 text-[11px] font-bold tracking-wider text-pine-950 uppercase">
            Up next
          </span>
        ) : null}
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold text-ink">{tour.name}</h3>
            <p className="mt-0.5 text-sm text-muted">
              {tour.country} · {tourDateLabelWithYear(tour)}
            </p>
          </div>
          <Link
            href={`/tours/${tour.id}`}
            aria-label={`View ${tour.name} details`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line text-pine-900 transition-colors group-hover:bg-page hover:border-pine-800"
          >
            <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-4">
          <CapacityBar reserved={tour.reserved} capacity={tour.capacity} remaining={tour.remaining} />
        </div>
      </div>
    </article>
  );
}
