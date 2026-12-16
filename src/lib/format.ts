import type { Tour } from "./types";

export function formatEUR(value: number): string {
  return `€${value.toLocaleString("en-GB")}`;
}

/** "7 Jun 2027" — always UTC, matching the fixture clock in API.md. */
export function formatDate(dateISO: string): string {
  const date = new Date(dateISO);
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** "7 Jun 2027, 09:42 UTC" for the details panel. */
export function formatDateTimeUTC(dateISO: string): string {
  const date = new Date(dateISO);
  const day = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }).format(date);
  return `${day}, ${time} UTC`;
}

/** "09:45" from an ISO timestamp, for the header sync indicator. */
export function formatTimeUTC(dateISO: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }).format(new Date(dateISO));
}

export function formatWeekday(dateISODate: string): string {
  // dateISODate is YYYY-MM-DD; parse as UTC midnight to avoid TZ drift.
  const date = new Date(`${dateISODate}T00:00:00Z`);
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    timeZone: "UTC",
  }).format(date);
}

export function formatLongDate(dateISO: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(dateISO));
}

export function greetingForHourUTC(dateISO: string): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hour12: false,
      timeZone: "UTC",
    }).format(new Date(dateISO)),
  );
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

/** Tour dateLabel is "12–18 Jun"; the year comes from startDate. */
export function tourDateLabelWithYear(tour: Pick<Tour, "dateLabel" | "startDate">): string {
  const year = tour.startDate.slice(0, 4);
  return `${tour.dateLabel} ${year}`;
}

export function riderLabel(riders: number): string {
  return riders === 1 ? "1 rider" : `${riders} riders`;
}

export function spotsLabel(remaining: number): string {
  if (remaining <= 0) return "Sold out";
  if (remaining === 1) return "1 spot left";
  return `${remaining} spots left`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase();
}
