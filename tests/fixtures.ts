import type { Booking, BookingListResponse, Tour } from "@/lib/types";

export const dolomites: Tour = {
  id: "dolomites",
  name: "Dolomites High Passes",
  country: "Italy",
  dateLabel: "12–18 Jun",
  startDate: "2027-06-12",
  endDate: "2027-06-18",
  priceEUR: 2490,
  capacity: 16,
  surface: "Road",
  base: "Bolzano",
  distanceKm: 548,
  ascentM: 9800,
  reserved: 13,
  remaining: 3,
};

export const mallorca: Tour = {
  id: "mallorca",
  name: "Mallorca Coast",
  country: "Spain",
  dateLabel: "20–24 Jun",
  startDate: "2027-06-20",
  endDate: "2027-06-24",
  priceEUR: 1590,
  capacity: 12,
  surface: "Road",
  base: "Palma",
  distanceKm: 362,
  ascentM: 4200,
  reserved: 8,
  remaining: 4,
};

export const tours: readonly Tour[] = [dolomites, mallorca];

export function makeBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: "SB-1084",
    name: "Maya Chen",
    email: "maya.chen@example.com",
    tourId: "dolomites",
    riders: 2,
    status: "Confirmed",
    createdAt: "2027-06-07T09:42:00.000Z",
    totalEUR: 4980,
    ...overrides,
  };
}

export function makeList(
  items: Booking[],
  overrides: Partial<BookingListResponse> = {},
): BookingListResponse {
  return {
    items,
    total: items.length,
    page: 1,
    pageSize: 8,
    counts: { All: 36, Confirmed: 24, Pending: 8, Cancelled: 4 },
    ...overrides,
  };
}
