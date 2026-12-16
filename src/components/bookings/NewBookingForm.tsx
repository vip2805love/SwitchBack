"use client";

import { useMemo, useRef, useState, type FormEvent } from "react";
import { AlertCircle, Clock3, Loader2, Users } from "lucide-react";
import { TourSelect } from "./TourSelect";
import { ApiRequestError, createBooking } from "@/lib/api";
import { firstInvalidField, validateBooking } from "@/lib/validation";
import { formatEUR, spotsLabel } from "@/lib/format";
import type { Booking, CreateBookingPayload, FieldErrors, Tour } from "@/lib/types";

// Owns the draft and the submit flow. Success/cancel are up to the
// caller, so this works in the drawer and on its own page.
export interface NewBookingFormProps {
  initialTours: readonly Tour[];
  // preselected from the tour page, if any
  initialTourId?: string | undefined;
  onSuccess: (booking: Booking) => void;
  onCancel: () => void;
}

const FIELD_IDS: Record<keyof FieldErrors, string> = {
  name: "full-name",
  email: "email-address",
  tourId: "tour-select",
  riders: "riders",
};

function newIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `booking-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function NewBookingForm({ initialTours, initialTourId, onSuccess, onCancel }: NewBookingFormProps) {
  // start blank, 1 rider, first tour with seats (or the preselected one)
  const firstAvailable =
    initialTours.find((t) => t.id === initialTourId && t.remaining > 0) ??
    initialTours.find((t) => t.remaining > 0) ??
    initialTours[0];

  const [tours, setTours] = useState<readonly Tour[]>(initialTours);
  const [draft, setDraft] = useState<CreateBookingPayload>({
    tourId: firstAvailable?.id ?? "",
    name: "",
    email: "",
    riders: 1,
  });
  const [showAllErrors, setShowAllErrors] = useState(false);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Reuse the key when retrying the same details; mint a new one as soon
  // as anything changes, otherwise the server rejects it as a key clash.
  const idempotencyRef = useRef<{ signature: string; key: string }>({
    signature: "",
    key: newIdempotencyKey(),
  });
  function keyFor(payload: CreateBookingPayload): string {
    const signature = JSON.stringify(payload);
    if (idempotencyRef.current.signature !== signature) {
      idempotencyRef.current = { signature, key: newIdempotencyKey() };
    }
    return idempotencyRef.current.key;
  }

  const selectedTour = tours.find((t) => t.id === draft.tourId) ?? tours[0];
  const clientErrors = useMemo(
    () => validateBooking(draft, tours),
    [draft, tours],
  );
  // Capacity error shows straight away; other errors wait until submit.
  const capacityError =
    selectedTour && draft.riders > selectedTour.remaining
      ? clientErrors.riders
      : undefined;

  // Don't spread serverErrors here - cleared fields sit in there as
  // undefined and would wipe out the capacity error. Bit us once.
  const displayErrors: FieldErrors = {};
  for (const field of ["name", "email", "tourId", "riders"] as const) {
    const message =
      serverErrors[field] ??
      (field === "riders" ? capacityError : undefined) ??
      (showAllErrors ? clientErrors[field] : undefined);
    if (message) displayErrors[field] = message;
  }

  const overCapacity = Boolean(
    selectedTour && (selectedTour.remaining <= 0 || draft.riders > selectedTour.remaining),
  );
  const total = selectedTour ? selectedTour.priceEUR * draft.riders : 0;

  function updateDraft<K extends keyof CreateBookingPayload>(
    field: K,
    value: CreateBookingPayload[K],
  ) {
    setDraft((prev) => ({ ...prev, [field]: value }));
    setServerErrors((prev) => ({ ...prev, [field]: undefined }));
    setGeneralError(null);
  }

  function focusField(field: keyof FieldErrors | undefined) {
    if (!field) return;
    document.getElementById(FIELD_IDS[field])?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return; // duplicate-submit guard (brief 04)

    const payload: CreateBookingPayload = {
      tourId: draft.tourId,
      name: draft.name.trim(),
      email: draft.email.trim(),
      riders: draft.riders,
    };

    const errors = validateBooking(payload, tours);
    setShowAllErrors(true);
    setServerErrors({});
    if (Object.keys(errors).length > 0) {
      focusField(firstInvalidField(errors));
      return;
    }

    setSubmitting(true);
    setGeneralError(null);
    try {
      const booking = await createBooking(payload, keyFor(payload));
      onSuccess(booking);
    } catch (error) {
      if (error instanceof ApiRequestError) {
        if (error.body.fields) {
          setServerErrors(error.body.fields);
          focusField(firstInvalidField(error.body.fields));
        }
        // seats changed while the form was open - update our copy, keep the draft
        if (typeof error.body.remaining === "number") {
          const remaining = error.body.remaining;
          setTours((prev) =>
            prev.map((t) =>
              t.id === payload.tourId
                ? { ...t, remaining, reserved: t.capacity - remaining }
                : t,
            ),
          );
        }
        if (!error.body.fields) {
          setGeneralError(error.message);
        }
      } else {
        setGeneralError("The booking could not be saved. Check your connection and try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  const inputClass = (invalid: boolean) =>
    `w-full rounded-xl border bg-card px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 transition-colors ${
      invalid ? "border-danger" : "border-line hover:border-pine-700/60"
    }`;

  return (
    <form onSubmit={handleSubmit} noValidate className="flex min-h-full flex-col">
      <div className="space-y-5 pb-2">
        <div>
          <span id="tour-label" className="mb-2 block text-sm font-semibold text-ink">
            Tour
          </span>
          <TourSelect
            tours={tours}
            value={draft.tourId}
            onChange={(tourId) => updateDraft("tourId", tourId)}
            invalid={Boolean(displayErrors.tourId)}
            describedById={displayErrors.tourId ? "tour-error" : undefined}
          />
          {displayErrors.tourId ? (
            <FieldError id="tour-error" message={displayErrors.tourId} />
          ) : null}
        </div>

        <div>
          <label htmlFor="full-name" className="mb-2 block text-sm font-semibold text-ink">
            Full name
          </label>
          <input
            id="full-name"
            type="text"
            autoComplete="name"
            placeholder="e.g. Lena Ortiz"
            value={draft.name}
            onChange={(e) => updateDraft("name", e.target.value)}
            aria-invalid={Boolean(displayErrors.name) || undefined}
            aria-describedby={displayErrors.name ? "name-error" : undefined}
            className={inputClass(Boolean(displayErrors.name))}
          />
          {displayErrors.name ? <FieldError id="name-error" message={displayErrors.name} /> : null}
        </div>

        <div>
          <label htmlFor="email-address" className="mb-2 block text-sm font-semibold text-ink">
            Email address
          </label>
          <input
            id="email-address"
            type="email"
            autoComplete="email"
            placeholder="name@example.com"
            value={draft.email}
            onChange={(e) => updateDraft("email", e.target.value)}
            aria-invalid={Boolean(displayErrors.email) || undefined}
            aria-describedby={displayErrors.email ? "email-error" : undefined}
            className={inputClass(Boolean(displayErrors.email))}
          />
          {displayErrors.email ? <FieldError id="email-error" message={displayErrors.email} /> : null}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="riders" className="mb-2 block text-sm font-semibold text-ink">
              Riders
            </label>
            <select
              id="riders"
              value={draft.riders}
              onChange={(e) => updateDraft("riders", Number(e.target.value))}
              aria-invalid={Boolean(displayErrors.riders) || undefined}
              aria-describedby={displayErrors.riders ? "riders-error" : undefined}
              className={`${inputClass(Boolean(displayErrors.riders))} appearance-none`}
            >
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "rider" : "riders"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className="mb-2 block text-sm font-semibold text-ink">Availability</span>
            <span className="flex items-center gap-2 rounded-xl bg-page px-3.5 py-2.5 text-sm font-medium text-pine-900">
              <Users aria-hidden="true" className="h-4 w-4 shrink-0" />
              {selectedTour ? spotsLabel(selectedTour.remaining) : "—"}
            </span>
          </div>
        </div>
        {displayErrors.riders ? (
          <div className="-mt-3">
            <FieldError id="riders-error" message={displayErrors.riders} />
          </div>
        ) : null}

        <div className="rounded-xl bg-page p-4">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-muted">
              {selectedTour ? formatEUR(selectedTour.priceEUR) : "—"} × {draft.riders}{" "}
              {draft.riders === 1 ? "rider" : "riders"}
            </span>
            <span className="font-semibold text-ink">{formatEUR(total)}</span>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-line pt-3">
            <span className="text-sm font-bold text-ink">Total</span>
            <span className="text-2xl font-bold text-ink">{formatEUR(total)}</span>
          </div>
        </div>

        <p className="flex items-start gap-2 text-sm text-muted">
          <Clock3 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          New bookings start as pending and hold the selected seats.
        </p>

        {generalError ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-danger-bg px-4 py-3 text-sm font-medium text-danger"
          >
            <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              {generalError}{" "}
              <span className="font-semibold">Your details are kept — try again.</span>
            </span>
          </p>
        ) : null}
      </div>

      <div className="sticky bottom-0 mt-auto flex gap-3 border-t border-line bg-card px-0 pt-4 pb-1">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="rounded-xl border border-line bg-card px-5 py-3 text-sm font-semibold text-ink transition-colors hover:bg-page disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting || overCapacity}
          aria-disabled={submitting || overCapacity}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-pine-950 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-pine-900 disabled:cursor-not-allowed disabled:bg-pine-950/35"
        >
          {submitting ? (
            <>
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" />
              Saving…
            </>
          ) : (
            "Create booking"
          )}
        </button>
      </div>
    </form>
  );
}

function FieldError({ id, message }: { id: string; message: string }) {
  return (
    <p id={id} role="alert" className="mt-2 flex items-center gap-1.5 text-sm font-medium text-danger">
      <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
      {message}
    </p>
  );
}
