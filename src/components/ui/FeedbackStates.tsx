import type { ReactNode } from "react";
import { AlertCircle, RefreshCw, SearchX } from "lucide-react";

// Empty/error panels. Retry/clear behaviour belongs to the parent.
export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center motion-safe:animate-none">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-line-soft text-pine-800">
        <SearchX aria-hidden="true" className="h-6 w-6" />
      </span>
      <h3 className="text-lg font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-lg border border-line bg-card px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-page focus-visible:outline-pine-800"
        >
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function ErrorState({
  title = "Couldn't load bookings",
  description = "Check your connection and try again.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-16 text-center">
      <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-danger-bg text-danger">
        <AlertCircle aria-hidden="true" className="h-6 w-6" />
      </span>
      <h3 className="text-lg font-bold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted">{description}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex items-center gap-2 rounded-lg border border-line bg-card px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-page"
        >
          <RefreshCw aria-hidden="true" className="h-4 w-4" />
          Try again
        </button>
      ) : null}
    </div>
  );
}

// Skeleton rows shaped like the bookings table.
export function BookingRowsSkeleton({ rows = 8 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="divide-y divide-line-soft">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-4 sm:px-5">
          <span className="skeleton-bar h-10 w-10 shrink-0 rounded-full bg-line-soft" />
          <span className="w-36 space-y-2">
            <span className="skeleton-bar block h-3 w-28 rounded bg-line-soft" />
            <span className="skeleton-bar block h-3 w-20 rounded bg-line-soft" />
          </span>
          <span className="ml-auto hidden w-32 space-y-2 sm:block">
            <span className="skeleton-bar block h-3 w-24 rounded bg-line-soft" />
            <span className="skeleton-bar block h-3 w-16 rounded bg-line-soft" />
          </span>
          <span className="skeleton-bar ml-auto hidden h-3 w-20 rounded bg-line-soft md:block" />
          <span className="skeleton-bar hidden h-7 w-24 rounded-full bg-line-soft lg:block" />
        </div>
      ))}
    </div>
  );
}

export function TableHeaderLabels({ sortLabel }: { sortLabel?: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className="hidden grid-cols-[2.2fr_2fr_1.1fr_0.7fr_0.9fr_1.1fr_24px] items-center gap-3 border-b border-line-soft bg-page/60 px-5 py-3 text-xs font-semibold text-muted md:grid"
    >
      <span>Lead guest</span>
      <span>Tour</span>
      <span>{sortLabel ?? "Booked on"}</span>
      <span>Riders</span>
      <span>Total</span>
      <span>Status</span>
      <span />
    </div>
  );
}
