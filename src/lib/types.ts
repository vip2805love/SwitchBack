// API shapes, mirrors seed.json / API.md

export type BookingStatus = "Confirmed" | "Pending" | "Cancelled";

export interface Tour {
  id: string;
  name: string;
  country: string;
  dateLabel: string;
  startDate: string;
  endDate: string;
  priceEUR: number;
  capacity: number;
  surface: "Road" | "Gravel";
  base: string;
  distanceKm: number;
  ascentM: number;
  // added by the API at runtime, not in seed.json
  reserved: number;
  remaining: number;
}

export interface Booking {
  id: string;
  name: string;
  email: string;
  tourId: string;
  riders: number;
  status: BookingStatus;
  createdAt: string;
  totalEUR: number;
}

export interface BookingListResponse {
  items: Booking[];
  total: number;
  page: number;
  pageSize: number;
  counts: Record<"All" | BookingStatus, number>;
}

export interface OverviewDay {
  date: string; // YYYY-MM-DD (UTC)
  count: number;
}

export interface OverviewResponse {
  asOf: string;
  days: OverviewDay[];
  nextTour: Tour;
  recent: Booking[];
}

export interface BookingQuery {
  q?: string;
  status?: BookingStatus | "";
  tour?: string;
  sort?: "newest" | "oldest";
  page?: number;
}

export interface CreateBookingPayload {
  tourId: string;
  name: string;
  email: string;
  riders: number;
}

export type FieldErrors = Partial<
  Record<"name" | "email" | "tourId" | "riders", string>
>;

// shape of the mock API's error responses
export interface ApiErrorBody {
  error?: string;
  fields?: FieldErrors;
  remaining?: number;
}
