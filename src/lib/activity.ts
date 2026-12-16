import type { OverviewDay } from "./types";

export interface ActivitySummary {
  /** Final 7 daily counts (chronological). */
  lastWeek: OverviewDay[];
  /** First 7 daily counts (chronological). */
  previousWeek: OverviewDay[];
  lastWeekTotal: number;
  previousWeekTotal: number;
  // null when there was no prior week - shown as "New this week" instead of ∞%
  deltaPercent: number | null;
  direction: "up" | "down" | "flat";
}

// Kept out of the chart component so it's easy to unit test.
export function summariseActivity(days: OverviewDay[]): ActivitySummary {
  const previousWeek = days.slice(0, 7);
  const lastWeek = days.slice(-7);
  const lastWeekTotal = lastWeek.reduce((sum, d) => sum + d.count, 0);
  const previousWeekTotal = previousWeek.reduce((sum, d) => sum + d.count, 0);

  const deltaPercent =
    previousWeekTotal === 0
      ? null
      : Math.round(((lastWeekTotal - previousWeekTotal) / previousWeekTotal) * 100);

  const direction =
    deltaPercent === null || deltaPercent === 0
      ? "flat"
      : deltaPercent > 0
        ? "up"
        : "down";

  return { lastWeek, previousWeek, lastWeekTotal, previousWeekTotal, deltaPercent, direction };
}
