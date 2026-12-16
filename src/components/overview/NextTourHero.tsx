import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import { tourDateLabelWithYear } from "@/lib/format";
import { tourImagePath } from "@/lib/api";
import type { Tour } from "@/lib/types";

// Hero for the next departure.
export function NextTourHero({ tour }: { tour: Tour }) {
  return (
    <section aria-label="Next departure" className="relative overflow-hidden rounded-2xl">
      <Image
        src={tourImagePath(tour.id)}
        alt=""
        width={1536}
        height={864}
        priority
        className="h-64 w-full object-cover sm:h-80 lg:h-full lg:min-h-[320px]"
        sizes="(max-width: 768px) 100vw, 66vw"
      />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-pine-950/85 via-pine-950/15 to-transparent" />

      <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-7">
        <span className="mb-auto inline-flex w-fit items-center gap-1.5 rounded-full bg-lime-accent px-3 py-1 text-[11px] font-bold tracking-wider text-pine-950 uppercase">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-pine-950" />
          Next departure
        </span>

        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{tour.name}</h2>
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

          <Link
            href={`/tours/${tour.id}`}
            aria-label={`View ${tour.name} tour details`}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-card text-pine-950 transition-transform hover:scale-105"
          >
            <ArrowUpRight aria-hidden="true" className="h-5 w-5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
