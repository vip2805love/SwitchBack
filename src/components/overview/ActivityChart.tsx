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
      className="rounded-2xl border border-line bg-card p-5 sm:p-6"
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

      <div className="mt-6 flex h-32 items-end gap-2 sm:gap-3" role="img" aria-label={`Bookings per day for the last seven days: ${summary.lastWeek.map((d: OverviewDay) => `${formatWeekday(d.date)} ${d.count}`).join(", ")}`}>
        {summary.lastWeek.map((day, index) => {
          const isToday = index === summary.lastWeek.length - 1;
          const heightPercent = Math.max(8, Math.round((day.count / max) * 100));
          return (
            <div key={day.date} className="flex flex-1 flex-col items-center justify-end gap-1.5 self-stretch">
              <span className={`text-xs ${isToday ? "font-bold text-ink" : "text-muted"}`}>
                {day.count}
              </span>
              <div
                className={`w-full rounded-t-md transition-[height] duration-300 motion-reduce:transition-none ${isToday ? "bg-lime-accent" : "bg-pine-900"}`}
                style={{ height: `${heightPercent}%` }}
              />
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
