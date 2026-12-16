import { describe, expect, it } from "vitest";
import { validateBooking } from "@/lib/validation";
import { tours } from "./fixtures";

const valid = {
  tourId: "dolomites", // 3 spots left
  name: "Lena Ortiz",
  email: "lena.ortiz@example.com",
  riders: 2,
};

describe("validateBooking (mirrors API.md server rules)", () => {
  it("accepts a valid draft", () => {
    expect(validateBooking(valid, tours)).toEqual({});
  });

  it("rejects empty/overlong names and malformed emails", () => {
    expect(validateBooking({ ...valid, name: "  " }, tours).name).toBeTruthy();
    expect(validateBooking({ ...valid, name: "x".repeat(81) }, tours).name).toBeTruthy();
    expect(validateBooking({ ...valid, email: "lena@example" }, tours).email).toBeTruthy();
    expect(validateBooking({ ...valid, email: "not-an-email" }, tours).email).toBeTruthy();
  });

  it("rejects unknown tours and out-of-range rider counts", () => {
    expect(validateBooking({ ...valid, tourId: "nope" }, tours).tourId).toBeTruthy();
    expect(validateBooking({ ...valid, riders: 0 }, tours).riders).toBeTruthy();
    expect(validateBooking({ ...valid, riders: 7 }, tours).riders).toBeTruthy();
    expect(validateBooking({ ...valid, riders: 1.5 }, tours).riders).toBeTruthy();
  });

  it("prevents overbooking against remaining spots", () => {
    expect(validateBooking({ ...valid, riders: 4 }, tours).riders).toBe(
      "Only 3 spots left. Choose 1–3 riders.",
    );
    expect(validateBooking({ ...valid, riders: 3 }, tours).riders).toBeUndefined();
  });
});
