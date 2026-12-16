import Image from "next/image";
import Link from "next/link";
import { NavLinks } from "./NavLinks";
import { getOverview } from "@/lib/api";
import { formatTimeUTC } from "@/lib/format";

// The "Synced" time comes from the API clock. If the API is down just
// hide it - not worth breaking every page over a header label.
export async function SiteHeader() {
  let syncedLabel: string | null = null;
  try {
    const overview = await getOverview();
    syncedLabel = formatTimeUTC(overview.asOf);
  } catch {
    syncedLabel = null;
  }

  return (
    <header className="bg-pine-950 text-white">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" aria-label="Switchback — overview" className="flex items-center">
          <Image src="/logo.svg" alt="Switchback" width={150} height={28} priority className="h-7 w-auto" />
        </Link>

        <NavLinks />

        <div className="ml-auto flex items-center gap-4 sm:gap-5">
          {syncedLabel ? (
            <span className="hidden items-center gap-2 text-sm text-white/80 md:inline-flex">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-lime-accent" />
              Synced {syncedLabel} UTC
            </span>
          ) : null}
          <span aria-hidden="true" className="hidden h-6 w-px bg-white/20 md:block" />
          <span className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-lime-soft text-xs font-bold text-pine-950"
            >
              LM
            </span>
            <span className="hidden text-sm font-semibold sm:block">Luca Moretti</span>
          </span>
        </div>
      </div>
    </header>
  );
}
