import type { CreateBookingPayload, FieldErrors, Tour } from "./types";

// Same rules as the server (API.md). We still rely on the server's
// 422/409 responses - this just gives instant feedback in the form.
export function validateBooking(
  draft: CreateBookingPayload,
  tours: readonly Tour[],
): FieldErrors {
  const errors: FieldErrors = {};
  const name = draft.name.trim();
  const email = draft.email.trim();
  const tour = tours.find((t) => t.id === draft.tourId);

  if (!name || name.length > 80) {
    errors.name = "Use a name of 1–80 characters.";
  }
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!tour) {
    errors.tourId = "Choose a tour.";
  }
  if (!Number.isInteger(draft.riders) || draft.riders < 1 || draft.riders > 6) {
    errors.riders = "Choose 1–6 riders.";
  } else if (tour) {
    if (tour.remaining <= 0) {
      errors.riders = "Sold out. Select another tour.";
    } else if (draft.riders > tour.remaining) {
      errors.riders =
        tour.remaining === 1
          ? "Only 1 spot left. Choose 1 rider."
          : `Only ${tour.remaining} spots left. Choose 1–${tour.remaining} riders.`;
    }
  }

  return errors;
}

export function firstInvalidField(errors: FieldErrors): keyof FieldErrors | undefined {
  for (const field of ["name", "email", "tourId", "riders"] as const) {
    if (errors[field]) return field;
  }
  return undefined;
}
