import { spotsLabel } from "@/lib/format";

// Shared by tour cards and the tour detail page.
export function CapacityBar({
  reserved,
  capacity,
  remaining,
  showLabel = true,
}: {
  reserved: number;
  capacity: number;
  remaining: number;
  showLabel?: boolean;
}) {
  const percent = capacity > 0 ? Math.min(100, Math.round((reserved / capacity) * 100)) : 0;
  const soldOut = remaining <= 0;
  return (
    <div>
      {showLabel ? (
        <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
          <span className="font-semibold text-ink">
            {reserved} of {capacity} riders
          </span>
          <span className={soldOut ? "font-medium text-amber-bar" : "text-muted"}>
            {spotsLabel(remaining)}
          </span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-label={`${reserved} of ${capacity} riders reserved`}
        aria-valuenow={reserved}
        aria-valuemin={0}
        aria-valuemax={capacity}
        className="h-1.5 overflow-hidden rounded-full bg-line-soft"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-300 ${soldOut ? "bg-amber-bar" : "bg-pine-700"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
