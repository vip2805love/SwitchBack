"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from "lucide-react";
import { BookingRow } from "./BookingRow";
import {
  BookingRowsSkeleton,
  EmptyState,
  ErrorState,
} from "@/components/ui/FeedbackStates";
import { getBookings } from "@/lib/api";
import { LatestRequestRunner } from "@/lib/latest-request";
import { pageWindow, parseBookingsQuery, serialiseBookingsQuery } from "@/lib/bookings-query";
import type {
  BookingListResponse,
  BookingQuery,
  BookingStatus,
  Tour,
} from "@/lib/types";

// The "smart" half of the bookings page: filter state lives in the URL
// (search is debounced, everything else is instant, page resets to 1 on
// any change), fetches are race-safe, and it renders the dumb rows/states.
// First paint comes from the server via initialData - we only refetch
// when the query actually changes.
export interface BookingsExplorerProps {
  tours: readonly Tour[];
  initialData: BookingListResponse | null;
  initialError: string | null;
  createdId: string | null;
}

type StatusFilter = "" | BookingStatus;
const STATUS_TABS: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: "", label: "All" },
  { value: "Confirmed", label: "Confirmed" },
  { value: "Pending", label: "Pending" },
  { value: "Cancelled", label: "Cancelled" },
];

export function BookingsExplorer({
  tours,
  initialData,
  initialError,
  createdId,
}: BookingsExplorerProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Query lives in local state, seeded from the URL. Can't just read
  // useSearchParams: our shallow history writes don't update the hook
  // inside this Suspense boundary (checked in Chrome - URL changed, hook
  // didn't, nothing refetched). So: local state + popstate sync below.
  const [query, setQuery] = useState<Required<BookingQuery>>(() =>
    parseBookingsQuery(new URLSearchParams(searchParams.toString())),
  );
  // Keep the latest query in a ref as well: debounce timers and in-flight
  // fetches must read the current state, not the render they started in.
  const queryRef = useRef(query);
  const queryKey = serialiseBookingsQuery(query);

  // Real Next navigations (link clicks etc.) do change the hook - adopt
  // those. Our own shallow writes don't, so this won't fight with them.
  const hookKey = useMemo(
    () => serialiseBookingsQuery(parseBookingsQuery(new URLSearchParams(searchParams.toString()))),
    [searchParams],
  );
  const lastHookKeyRef = useRef(hookKey);
  useEffect(() => {
    if (hookKey !== lastHookKeyRef.current) {
      lastHookKeyRef.current = hookKey;
      const parsed = parseBookingsQuery(new URLSearchParams(hookKey));
      queryRef.current = parsed;
      setQuery(parsed);
    }
  }, [hookKey]);

  // Back/Forward: take whatever the URL says now.
  useEffect(() => {
    function onPopState() {
      const parsed = parseBookingsQuery(new URLSearchParams(window.location.search));
      queryRef.current = parsed;
      setQuery(parsed);
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const [data, setData] = useState<BookingListResponse | null>(initialData);
  const [error, setError] = useState<string | null>(initialError);
  const [loading, setLoading] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [searchInput, setSearchInput] = useState(query.q);
  // Tab counts scoped to the current search/tour (the API only sends global ones).
  const [scopedCounts, setScopedCounts] = useState<BookingListResponse["counts"] | null>(null);

  const runnerRef = useRef(new LatestRequestRunner());
  const scopedRunnerRef = useRef(new LatestRequestRunner());
  const requestedKeyRef = useRef<string>(queryKey);
  // The `total` of the list request for a query key. The tab-count
  // effect reuses it for the selected status instead of sending the
  // exact same request a second time.
  const listTotalRef = useRef<{ key: string; total: Promise<number> } | null>(
    initialData ? { key: queryKey, total: Promise.resolve(initialData.total) } : null,
  );
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const tourById = useMemo(() => {
    const map = new Map<string, Tour>();
    for (const tour of tours) map.set(tour.id, tour);
    return map;
  }, [tours]);

  /* ---------------- URL writes ---------------- */

  const updateQuery = useCallback(
    (patch: Partial<Required<BookingQuery>>, resetPage = true) => {
      // A filter click can land while the search debounce is still pending.
      // Flush the typed search into this update instead of letting the
      // timer fire later with a stale copy of the query and undo the filter.
      let effectivePatch = patch;
      if (debounceRef.current !== null && patch.q === undefined) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
        effectivePatch = { ...patch, q: searchInput.trim() };
      }
      const previous = queryRef.current;
      const next: Required<BookingQuery> = {
        ...previous,
        ...effectivePatch,
        page: resetPage ? 1 : (effectivePatch.page ?? previous.page),
      };
      queryRef.current = next;
      setQuery(next);
      const qs = serialiseBookingsQuery(next);
      // pushState, not router.replace: replace refetched the whole page
      // from the server on every keystroke (and Chrome testing showed
      // those navigations getting dropped under prefetch load). This
      // keeps the URL shareable, one history entry per filter state,
      // and no server round-trip - the fetch effect below does the work.
      window.history.pushState(window.history.state, "", qs ? `${pathname}?${qs}` : pathname);
    },
    [pathname, searchInput],
  );

  /* ---------------- Search input (debounced) ---------------- */

  // Follow external URL changes (Back/Forward, clear), but leave the
  // input alone while it already holds what was committed (including a
  // trailing space the user is still typing).
  useEffect(() => {
    setSearchInput((prev) => (prev.trim() === query.q ? prev : query.q));
  }, [query.q]);

  function onSearchChange(value: string) {
    setSearchInput(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      updateQuery({ q: value.trim() });
    }, 250);
  }

  function clearSearch() {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    setSearchInput("");
    updateQuery({ q: "" });
    // The × button unmounts when the input empties - put focus back
    // in the box instead of dropping it on <body>.
    document.getElementById("booking-search")?.focus();
  }

  function clearFilters() {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    setSearchInput("");
    // Only push a history entry when the URL actually had filters;
    // sorting and the rest of the history stack stay untouched.
    if (queryRef.current.q || queryRef.current.status || queryRef.current.tour) {
      updateQuery({ q: "", status: "", tour: "" });
    }
    document.getElementById("booking-search")?.focus();
  }

  // Only status/tour count as "filters" for the toolbar button: a search
  // on its own already has the × in the search box. When a filter is on,
  // the button still clears the search along with it.
  const hasActiveFilters = Boolean(query.status || query.tour);

  useEffect(() => {
    const runner = runnerRef.current;
    const scopedRunner = scopedRunnerRef.current;
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      runner.cancel();
      scopedRunner.cancel();
    };
  }, []);

  /* ---------------- Fetching (race-safe) ---------------- */

  const fetchForQuery = useCallback(
    async (forQuery: Required<BookingQuery>, key: string) => {
      requestedKeyRef.current = key;
      setLoading(true);
      setError(null);
      try {
        const request = runnerRef.current.run((signal) =>
          getBookings(forQuery, signal),
        );
        listTotalRef.current = {
          key,
          total: request.then((r) => {
            if (r === null) throw new Error("superseded");
            return r.total;
          }),
        };
        // Nobody may be waiting on it; don't report its failure as unhandled.
        listTotalRef.current.total.catch(() => {});
        const result = await request;
        if (result === null) return; // superseded — newest request wins
        // The query may have moved on before the effect for it started
        // the next fetch; never paint a response for an old query.
        if (serialiseBookingsQuery(queryRef.current) !== key) return;
        setData(result);
      } catch (err) {
        if (requestedKeyRef.current !== key) return;
        if (serialiseBookingsQuery(queryRef.current) !== key) return;
        setError(
          err instanceof Error && err.message
            ? err.message
            : "Could not load bookings. Try again.",
        );
        // Keep the last good data so tab counts don't blank out on error.
      } finally {
        if (requestedKeyRef.current === key) setLoading(false);
      }
    },
    [],
  );

  // Refetch when the query changes. First load is already satisfied by
  // the server payload, so this doesn't double-fetch.
  useEffect(() => {
    if (requestedKeyRef.current === queryKey && data !== null) return;
    if (requestedKeyRef.current === queryKey && error !== null) return;
    void fetchForQuery(query, queryKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryKey]);

  function retry() {
    requestedKeyRef.current = "";
    void fetchForQuery(query, queryKey);
  }

  // After creating a booking we land here with ?created=<id> on an
  // already-mounted explorer, so initialData is ignored and `created`
  // isn't in the query key. Reset to the unfiltered list and refetch,
  // otherwise the banner shows over stale, still-filtered rows.
  const prevCreatedRef = useRef(createdId);
  useEffect(() => {
    if (createdId && createdId !== prevCreatedRef.current) {
      prevCreatedRef.current = createdId;
      setBannerDismissed(false);
      const unfiltered: Required<BookingQuery> = {
        q: "",
        status: "",
        tour: "",
        sort: "newest",
        page: 1,
      };
      queryRef.current = unfiltered;
      setQuery(unfiltered);
      void fetchForQuery(unfiltered, serialiseBookingsQuery(unfiltered));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createdId]);

  // The API always sends global counts, so with a tour picked or a search
  // typed the tabs would still say "All 36 · Pending 8" while the list
  // shows 6 guests, or none at all. Fetch the per-status totals for the
  // current search + tour and show those. The status filter itself is left
  // out on purpose: each tab says what you'd get by clicking it.
  // The selected status's count is the list's own total, so that one is
  // taken from the list request (this effect runs after the fetch effect
  // above has started it) rather than fetched twice.
  useEffect(() => {
    const tourId = query.tour;
    const q = query.q;
    if (!tourId && !q) {
      scopedRunnerRef.current.cancel();
      setScopedCounts(null);
      return;
    }
    setScopedCounts(null);
    void (async () => {
      try {
        const totals = await scopedRunnerRef.current.run(async (signal) => {
          const statuses = ["Confirmed", "Pending", "Cancelled"] as const;
          const current = queryRef.current;
          const shared = listTotalRef.current;
          const fetchTotal = (status: (typeof statuses)[number]) =>
            getBookings({ q, tour: tourId, status, page: 1 }, signal).then((p) => p.total);
          return Promise.all(
            statuses.map((status) =>
              status === current.status &&
              shared !== null &&
              shared.key === serialiseBookingsQuery(current)
                ? // Same request as the list - reuse it; only fetch
                  // separately if the list request was cancelled.
                  shared.total.catch(() => fetchTotal(status))
                : fetchTotal(status),
            ),
          );
        });
        if (!totals) return;
        const confirmed = totals[0] ?? 0;
        const pending = totals[1] ?? 0;
        const cancelled = totals[2] ?? 0;
        setScopedCounts({
          All: confirmed + pending + cancelled,
          Confirmed: confirmed,
          Pending: pending,
          Cancelled: cancelled,
        });
      } catch {
        // Tab counts just stay blank - the list itself reports load errors.
      }
    })();
  }, [query.tour, query.q]);

  /* ---------------- Derived paging ---------------- */

  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / (data?.pageSize ?? 8)));
  const currentPage = Math.min(query.page, totalPages);
  const rangeStart = total === 0 ? 0 : (currentPage - 1) * (data?.pageSize ?? 8) + 1;
  const rangeEnd = Math.min(total, currentPage * (data?.pageSize ?? 8));
  const pages = pageWindow(currentPage, totalPages);
  // No search/tour: the API's global counts. Otherwise the scoped ones.
  const counts = query.tour || query.q ? (scopedCounts ?? undefined) : data?.counts;

  function dismissBanner() {
    setBannerDismissed(true);
    const params = new URLSearchParams(searchParams.toString());
    params.delete("created");
    const qs = params.toString();
    window.history.pushState(window.history.state, "", qs ? `${pathname}?${qs}` : pathname);
  }

  const sortButtonLabel =
    query.sort === "newest" ? "Sort by booked on, newest first" : "Sort by booked on, oldest first";
  const SortIcon = query.sort === "newest" ? ArrowDown : ArrowUp;

  return (
    <div>
      {createdId && !bannerDismissed ? (
        <div
          role="status"
          className="mb-5 flex items-center gap-2.5 rounded-xl bg-pine-950 px-4 py-3 text-sm font-semibold text-white"
        >
          <CheckCircle2 aria-hidden="true" className="h-5 w-5 shrink-0 text-lime-accent" />
          <span>
            Booking <span className="font-mono">{createdId}</span> created
          </span>
          <button
            type="button"
            onClick={dismissBanner}
            aria-label="Dismiss confirmation"
            className="ml-auto flex h-7 w-7 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      {/* Toolbar: status tabs (desktop) / selects (mobile) + search + tour */}
      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center">
        <div role="tablist" aria-label="Filter by status" className="hidden items-center gap-1 md:flex">
          {STATUS_TABS.map((tab) => {
            const active = query.status === tab.value;
            const count = counts?.[tab.label as keyof typeof counts];
            return (
              <button
                key={tab.label}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => updateQuery({ status: tab.value })}
                className={`rounded-full px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                  active ? "bg-pine-950 text-white" : "text-muted hover:bg-card hover:text-ink"
                }`}
              >
                {tab.label}{" "}
                {count !== undefined ? (
                  <span className={active ? "text-lime-accent" : "text-muted"}>{count}</span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex flex-1 flex-col gap-3 sm:flex-row lg:justify-end">
          <div className="relative flex-1 lg:max-w-xs">
            <label htmlFor="booking-search" className="sr-only">
              Search guest, email or booking ID
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
            />
            {/* type="text", not "search": search inputs get a native clear
                button in Chrome/WebKit, which renders a second × next to
                our own. Our button below is the only one, everywhere. */}
            <input
              id="booking-search"
              type="text"
              value={searchInput}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search guest, email or ID"
              aria-describedby="booking-search-status"
              className="w-full rounded-xl border border-line bg-card py-2.5 pr-9 pl-10 text-sm text-ink placeholder:text-muted/80"
            />
            {searchInput ? (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-page hover:text-ink"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            ) : null}
          </div>

          <div className="grid grid-cols-2 gap-3 sm:flex">
            <div className="relative md:hidden">
              <label htmlFor="status-select" className="sr-only">
                Filter by status
              </label>
              <select
                id="status-select"
                value={query.status}
                onChange={(e) => updateQuery({ status: e.target.value as StatusFilter })}
                className="w-full appearance-none rounded-xl border border-line bg-card px-3.5 py-2.5 pr-9 text-sm text-ink"
              >
                {STATUS_TABS.map((tab) => (
                  <option key={tab.label} value={tab.value}>
                    {tab.label === "All" ? "All statuses" : tab.label}
                    {counts ? ` (${counts[tab.label as keyof typeof counts]})` : ""}
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted" />
            </div>

            <div className="relative">
              <label htmlFor="tour-select-filter" className="sr-only">
                Filter by tour
              </label>
              <select
                id="tour-select-filter"
                value={query.tour}
                onChange={(e) => updateQuery({ tour: e.target.value })}
                className="w-full appearance-none rounded-xl border border-line bg-card px-3.5 py-2.5 pr-9 text-sm text-ink sm:w-44"
              >
                <option value="">All tours</option>
                {tours.map((tour) => (
                  <option key={tour.id} value={tour.id}>
                    {tour.name}
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-muted" />
            </div>
          </div>

          {hasActiveFilters ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-line bg-card px-3.5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-page"
            >
              <X aria-hidden="true" className="h-4 w-4" />
              Clear filters
            </button>
          ) : null}
        </div>
      </div>
      <span id="booking-search-status" role="status" aria-live="polite" className="sr-only">
        {loading ? "Loading bookings" : error ? "Bookings failed to load" : `${total} bookings found`}
      </span>

      {/* List card */}
      <div className="overflow-hidden rounded-2xl border border-line bg-card" aria-busy={loading}>
        {/* Desktop table header with sort toggle */}
        <div className="hidden grid-cols-[2.2fr_2fr_1.1fr_0.7fr_0.9fr_1.1fr_24px] items-center gap-3 border-b border-line-soft bg-page/60 px-5 py-3 text-xs font-semibold text-muted md:grid">
          <span>Lead guest</span>
          <span>Tour</span>
          <button
            type="button"
            onClick={() => updateQuery({ sort: query.sort === "newest" ? "oldest" : "newest" })}
            aria-label={sortButtonLabel}
            className="inline-flex items-center gap-1 text-left text-xs font-semibold text-muted hover:text-ink"
          >
            Booked on <SortIcon aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
          <span>Riders</span>
          <span>Total</span>
          <span>Status</span>
          <span />
        </div>

        {/* Mobile sort control */}
        <div className="border-b border-line-soft px-4 py-2.5 md:hidden">
          <button
            type="button"
            onClick={() => updateQuery({ sort: query.sort === "newest" ? "oldest" : "newest" })}
            aria-label={sortButtonLabel}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted hover:text-ink"
          >
            Booked on <SortIcon aria-hidden="true" className="h-3.5 w-3.5" />
            <span className="font-normal">({query.sort === "newest" ? "newest first" : "oldest first"})</span>
          </button>
        </div>

        {error ? (
          <ErrorState onRetry={retry} />
        ) : loading && !data ? (
          <BookingRowsSkeleton rows={8} />
        ) : data && data.items.length === 0 ? (
          query.q && !query.status && !query.tour ? (
            <EmptyState
              title="No bookings found"
              description={`No guest, email or booking ID matches "${query.q}".`}
              actionLabel="Clear search"
              onAction={clearSearch}
            />
          ) : (
            <EmptyState
              title="No bookings found"
              description="No bookings match the selected filters."
              actionLabel="Clear filters"
              onAction={clearFilters}
            />
          )
        ) : (
          <ul className={`divide-y divide-line-soft ${loading ? "opacity-60" : ""}`}>
            {data?.items.map((booking) => (
              <li key={booking.id}>
                <BookingRow booking={booking} tour={tourById.get(booking.tourId)} />
              </li>
            ))}
          </ul>
        )}

        {/* Pagination footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft px-4 py-3.5 sm:px-5">
          <p className="text-sm text-muted">
            {total === 0 ? "0 bookings" : `${rangeStart}–${rangeEnd} of ${total} bookings`}
          </p>
          <nav aria-label="Bookings pages" className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1 || loading}
              onClick={() => updateQuery({ page: currentPage - 1 }, false)}
              aria-label="Previous page"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink transition-colors hover:bg-page disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
            </button>
            {pages.map((page, i) =>
              page === "…" ? (
                <span key={`ellipsis-${i}`} aria-hidden="true" className="px-1 text-muted">
                  …
                </span>
              ) : (
                <button
                  key={page}
                  type="button"
                  disabled={loading}
                  onClick={() => updateQuery({ page }, false)}
                  aria-current={page === currentPage ? "page" : undefined}
                  aria-label={`Page ${page}`}
                  className={`h-9 min-w-9 rounded-lg px-2 text-sm font-semibold transition-colors ${
                    page === currentPage
                      ? "bg-pine-950 text-white"
                      : "text-ink hover:bg-page"
                  }`}
                >
                  {page}
                </button>
              ),
            )}
            <button
              type="button"
              disabled={currentPage >= totalPages || loading}
              onClick={() => updateQuery({ page: currentPage + 1 }, false)}
              aria-label="Next page"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-ink transition-colors hover:bg-page disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </button>
          </nav>
        </div>
      </div>
    </div>
  );
}
