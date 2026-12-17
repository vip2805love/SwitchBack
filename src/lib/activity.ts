import type { OverviewDay } from "./types";

export interface ActivitySummary {
  /** Final 7 daily counts (chronological). */
  lastWeek: OverviewDay[];
  /** The 7 daily counts immediately before lastWeek (chronological). */
  previousWeek: OverviewDay[];
  lastWeekTotal: number;
  previousWeekTotal: number;
  // null when there was no prior week - shown as "New this week" instead of ∞%
  deltaPercent: number | null;
  direction: "up" | "down" | "flat";
}

// Kept out of the chart component so it's easy to unit test.
export function summariseActivity(days: OverviewDay[]): ActivitySummary {
  const chronological = [...days].sort((a, b) => a.date.localeCompare(b.date));
  // Anchor both weeks to the end of the range. The old slice(0, 7) only
  // worked because the API happens to send exactly 14 days; for a longer
  // range it compared the oldest week with the newest one (and for fewer
  // than 14 days both slices overlapped).
  const lastWeek = chronological.slice(-7);
  const previousWeek = chronological.slice(-14, -7);
  const lastWeekTotal = lastWeek.reduce((sum, d) => sum + d.count, 0);
  const previousWeekTotal = previousWeek.reduce((sum, d) => sum + d.count, 0);

  const deltaPercent =
    previousWeekTotal === 0
      ? lastWeekTotal === 0
        ? 0 // no bookings in either week - "0%", not "New this week"
        : null // first week with activity - shown as "New this week"
      : Math.round(((lastWeekTotal - previousWeekTotal) / previousWeekTotal) * 100);

  const direction =
    deltaPercent === null || deltaPercent === 0
      ? "flat"
      : deltaPercent > 0
        ? "up"
        : "down";

  return { lastWeek, previousWeek, lastWeekTotal, previousWeekTotal, deltaPercent, direction };
}
