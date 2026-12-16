import { describe, expect, it } from "vitest";
import { summariseActivity } from "@/lib/activity";
import type { OverviewDay } from "@/lib/types";

function days(counts: number[]): OverviewDay[] {
  const base = Date.parse("2027-05-25T00:00:00Z");
  return counts.map((count, i) => ({
    date: new Date(base + i * 86_400_000).toISOString().slice(0, 10),
    count,
  }));
}

describe("summariseActivity", () => {
  it("compares the final 7 days with the prior 7 (24 vs 12 = +100%)", () => {
    // Sums mirror the seed fixture: prior week 12, last week 24.
    const summary = summariseActivity(days([1, 2, 2, 1, 3, 1, 2, 3, 1, 3, 5, 2, 6, 4]));
    expect(summary.lastWeekTotal).toBe(24);
    expect(summary.previousWeekTotal).toBe(12);
    expect(summary.deltaPercent).toBe(100);
    expect(summary.direction).toBe("up");
    expect(summary.lastWeek).toHaveLength(7);
    expect(summary.previousWeek).toHaveLength(7);
  });

  it("returns a null delta when the prior week is zero", () => {
    const summary = summariseActivity(days([0, 0, 0, 0, 0, 0, 0, 1, 0, 2, 0, 1, 0, 0]));
    expect(summary.deltaPercent).toBeNull();
    expect(summary.direction).toBe("flat");
  });

  it("reports a decline as a negative delta", () => {
    const summary = summariseActivity(days([2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1]));
    expect(summary.deltaPercent).toBe(-50);
    expect(summary.direction).toBe("down");
  });
});
