import type { BookingQuery, BookingStatus } from "./types";

const STATUSES: readonly BookingStatus[] = ["Confirmed", "Pending", "Cancelled"];

// URL <-> query helpers. Defaults are left out of the URL, so a plain
// /bookings means q="", all statuses/tours, newest, page 1.
export function parseBookingsQuery(params: URLSearchParams): Required<BookingQuery> {
  const statusParam = params.get("status") ?? "";
  const status = (STATUSES as readonly string[]).includes(statusParam)
    ? (statusParam as BookingStatus)
    : "";
  const sort = params.get("sort") === "oldest" ? "oldest" : "newest";
  const pageParam = Number(params.get("page") ?? "1");
  const page = Number.isSafeInteger(pageParam) && pageParam > 0 ? pageParam : 1;

  return {
    q: params.get("q") ?? "",
    status,
    tour: params.get("tour") ?? "",
    sort,
    page,
  };
}

export function serialiseBookingsQuery(query: Required<BookingQuery>): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.tour) params.set("tour", query.tour);
  if (query.sort === "oldest") params.set("sort", "oldest");
  if (query.page > 1) params.set("page", String(query.page));
  return params.toString();
}

// e.g. 1 … 4 5 6 … 12 - keeps the pager short on long lists
export function pageWindow(current: number, totalPages: number): Array<number | "…"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = new Set<number>([1, totalPages, current - 1, current, current + 1]);
  const sorted = [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, b) => a - b);
  const result: Array<number | "…"> = [];
  sorted.forEach((page, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && page - prev > 1) result.push("…");
    result.push(page);
  });
  return result;
}
