import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import type { ActivitySummary } from "@/lib/activity";
import { formatWeekday } from "@/lib/format";
import type { OverviewDay } from "@/lib/types";

// All the maths is in lib/activity.ts - this just draws it.
function DeltaBadge({ summary }: { summary: ActivitySummary }) {
  if (summary.deltaPercent === null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-line-soft px-2 py-0.5 text-xs font-bold text-muted">
        <Minus aria-hidden="true" className="h-3.5 w-3.5" />
        New this week
      </span>
    );
  }

  const Icon =
    summary.direction === "up" ? TrendingUp : summary.direction === "down" ? TrendingDown : Minus;
  const label =
    summary.direction === "flat"
      ? "0%"
      : `${summary.direction === "up" ? "+" : ""}${summary.deltaPercent}%`;

  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-lime-soft px-2 py-0.5 text-xs font-bold text-pine-800">
      <Icon aria-hidden="true" className="h-3.5 w-3.5" />
      {label}
    </span>
  );
}

export function ActivityChart({
  summary,
  rangeLabel,
}: {
  summary: ActivitySummary;
  rangeLabel: string;
}) {
  const max = Math.max(1, ...summary.lastWeek.map((d) => d.count));

  return (
    <section
      aria-labelledby="activity-heading"
      className="flex flex-col rounded-2xl border border-line bg-card p-5 sm:p-6"
    >
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="activity-heading" className="text-base font-bold text-ink">
          Booking activity
        </h2>
        <span className="text-sm text-muted">{rangeLabel}</span>
      </div>

      <div className="mt-3 flex flex-wrap items-end gap-x-3 gap-y-1">
        <span className="text-4xl leading-none font-bold text-ink">{summary.lastWeekTotal}</span>
        <DeltaBadge summary={summary} />
        <span className="w-full text-xs text-muted sm:w-auto">vs previous 7 days</span>
      </div>

      {/* The grid row stretches this card to the hero's height, so the
          plot grows (flex-1) to fill whatever is left instead of leaving a
          blank band under the bars; min-h-28 keeps it usable when stacked
          on mobile. Bar height is a percentage of the plot track only,
          never of the whole column (which also holds the labels), so the
          tallest bar can't overflow. A zero day has no bar at all. */}
      <div
        className="mt-6 flex min-h-28 flex-1 gap-2 sm:gap-3"
        role="img"
        aria-label={`Bookings per day for the last seven days: ${summary.lastWeek.map((d: OverviewDay) => `${formatWeekday(d.date)} ${d.count}`).join(", ")}`}
      >
        {summary.lastWeek.map((day, index) => {
          const isToday = index === summary.lastWeek.length - 1;
          const heightPercent =
            day.count === 0 ? 0 : Math.max(4, Math.round((day.count / max) * 100));
          return (
            <div key={day.date} className="flex flex-1 flex-col items-center gap-1.5">
              {/* top-5 reserves room for the count above the tallest bar */}
              <div className="relative min-h-28 w-full flex-1">
                <div className="absolute inset-x-0 top-5 bottom-0">
                  <span
                    className={`absolute inset-x-0 text-center text-xs transition-[bottom] duration-300 motion-reduce:transition-none ${isToday ? "font-bold text-ink" : "text-muted"}`}
                    style={{ bottom: `calc(${heightPercent}% + 6px)` }}
                  >
                    {day.count}
                  </span>
                  <div
                    aria-hidden="true"
                    className={`absolute inset-x-0 bottom-0 rounded-t-md transition-[height] duration-300 motion-reduce:transition-none ${isToday ? "bg-lime-accent" : "bg-pine-900"}`}
                    style={{ height: `${heightPercent}%` }}
                  />
                </div>
              </div>
              <span className={`text-[11px] ${isToday ? "font-bold text-ink" : "text-muted"}`}>
                {formatWeekday(day.date)}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
