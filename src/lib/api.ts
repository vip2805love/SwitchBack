import type {
  ApiErrorBody,
  Booking,
  BookingListResponse,
  BookingQuery,
  CreateBookingPayload,
  OverviewResponse,
  Tour,
} from "./types";

// Has to be NEXT_PUBLIC_ because client components call the API too.
export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:4317"
).replace(/\/$/, "");

export class ApiRequestError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.error ?? "Request failed. Try again.");
    this.name = "ApiRequestError";
    this.status = status;
    this.body = body;
  }
}

async function parseBody<T>(response: Response): Promise<T> {
  const body = (await response.json().catch(() => ({}))) as T & ApiErrorBody;
  if (!response.ok) {
    throw new ApiRequestError(response.status, body as ApiErrorBody);
  }
  return body;
}

// no-store everywhere: another tab may have just taken the last seats.
async function getJson<T>(
  path: string,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    cache: "no-store",
    ...(signal ? { signal } : {}),
  });
  return parseBody<T>(response);
}

export function buildBookingsQuery(query: BookingQuery): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.tour) params.set("tour", query.tour);
  params.set("sort", query.sort ?? "newest");
  params.set("page", String(query.page ?? 1));
  return params.toString();
}

export function getOverview(signal?: AbortSignal): Promise<OverviewResponse> {
  return getJson<OverviewResponse>("/overview", signal);
}

export function getTours(signal?: AbortSignal): Promise<Tour[]> {
  return getJson<Tour[]>("/tours", signal);
}

export function getBookings(
  query: BookingQuery,
  signal?: AbortSignal,
): Promise<BookingListResponse> {
  return getJson<BookingListResponse>(
    `/bookings?${buildBookingsQuery(query)}`,
    signal,
  );
}

export function getBooking(
  id: string,
  signal?: AbortSignal,
): Promise<Booking> {
  return getJson<Booking>(`/bookings/${encodeURIComponent(id)}`, signal);
}

// Throws ApiRequestError with the server's `fields`/`remaining` on it,
// so the form can show 422/409 errors properly. Caller manages the key.
export async function createBooking(
  payload: CreateBookingPayload,
  idempotencyKey: string,
  signal?: AbortSignal,
): Promise<Booking> {
  const response = await fetch(`${API_BASE_URL}/bookings`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify(payload),
    ...(signal ? { signal } : {}),
  });
  return parseBody<Booking>(response);
}

export function tourImagePath(tourId: string): string {
  // assets/ filenames match tour IDs (README).
  return `/images/tours/${tourId}.jpeg`;
}
