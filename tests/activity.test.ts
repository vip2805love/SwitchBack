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

  it("compares the two weeks at the end of a longer range", () => {
    // 21 days: an old quiet week, then a prior week of 7 and a last week of 14.
    const counts = [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2];
    const summary = summariseActivity(days(counts));
    expect(summary.previousWeekTotal).toBe(7);
    expect(summary.lastWeekTotal).toBe(14);
    expect(summary.deltaPercent).toBe(100);
    expect(summary.lastWeek[0]?.count).toBe(2);
  });

  it("does not overlap the weeks when fewer than 14 days are sent", () => {
    const summary = summariseActivity(days([1, 1, 1, 2, 2, 2, 2, 2, 2, 2]));
    expect(summary.previousWeek).toHaveLength(3);
    expect(summary.lastWeek).toHaveLength(7);
    expect(summary.previousWeekTotal).toBe(3);
    expect(summary.lastWeekTotal).toBe(14);
  });

  it("shows 0% rather than 'New this week' when both weeks are empty", () => {
    const summary = summariseActivity(days([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
    expect(summary.deltaPercent).toBe(0);
    expect(summary.direction).toBe("flat");
  });

  it("returns 0% when both weeks are equal and non-zero", () => {
    const summary = summariseActivity(days([2, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0]));
    expect(summary.deltaPercent).toBe(0);
    expect(summary.direction).toBe("flat");
  });
});
