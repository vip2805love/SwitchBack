import { describe, expect, it } from "vitest";
import { LatestRequestRunner } from "@/lib/latest-request";

describe("LatestRequestRunner", () => {
  it("keeps only the newest result when requests overlap", async () => {
    const runner = new LatestRequestRunner();
    let resolveSlow: ((value: string) => void) | undefined;
    const slowPromise = new Promise<string>((resolve) => {
      resolveSlow = resolve;
    });

    // First request is slow and ignores its AbortSignal entirely —
    // the runner must still drop its late result.
    const slow = runner.run(() => slowPromise);
    const fast = runner.run(async () => "newest");

    await expect(fast).resolves.toBe("newest");
    resolveSlow!("stale");
    await expect(slow).resolves.toBeNull();
  });

  it("aborts the previous task's signal when a new run starts", async () => {
    const runner = new LatestRequestRunner();
    let firstSignal: AbortSignal | undefined;
    const first = runner.run((signal) => {
      firstSignal = signal;
      return new Promise<string>(() => {});
    });
    void first;
    void runner.run(async () => "second");
    expect(firstSignal?.aborted).toBe(true);
  });

  it("surfaces genuine failures from the current request", async () => {
    const runner = new LatestRequestRunner();
    await expect(
      runner.run(async () => {
        throw new Error("Could not load bookings.");
      }),
    ).rejects.toThrow("Could not load bookings.");
  });

  it("swallows failures from superseded requests", async () => {
    const runner = new LatestRequestRunner();
    const stale = runner.run(async () => {
      throw new Error("stale failure");
    });
    const current = runner.run(async () => "fresh");
    await expect(current).resolves.toBe("fresh");
    await expect(stale).resolves.toBeNull();
  });
});
