import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BookingsExplorer } from "@/components/bookings/BookingsExplorer";
import { makeBooking, makeList, tours } from "./fixtures";

// Mutable fake URL — tests drive it like Back/Forward navigation would.
const nav = vi.hoisted(() => ({ paramsString: "" }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    replace: vi.fn(),
    push: vi.fn(),
    back: vi.fn(),
    refresh: vi.fn(),
  }),
  usePathname: () => "/bookings",
  useSearchParams: () => new URLSearchParams(nav.paramsString),
}));

vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const { src, alt } = props as { src: string; alt?: string };
    return <img src={src} alt={alt ?? ""} />;
  },
}));

function jsonResponse(body: unknown): Response {
  return { ok: true, status: 200, json: async () => body } as Response;
}

type FetchMock = ReturnType<typeof vi.fn>;

function requestedUrls(fetchMock: FetchMock): URL[] {
  return fetchMock.mock.calls.map((call) => new URL(String(call[0])));
}

afterEach(() => {
  nav.paramsString = "";
  window.history.replaceState(null, "", "/");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("BookingsExplorer", () => {
  it("shows the failed-request state and recovers on Try again", async () => {
    const fetchMock: FetchMock = vi.fn(async () =>
      jsonResponse(makeList([makeBooking({ name: "Recovered Guest" })])),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <BookingsExplorer
        tours={tours}
        initialData={null}
        initialError="Could not load bookings."
        createdId={null}
      />,
    );

    expect(screen.getByText("Couldn't load bookings")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Try again/ }));

    expect(await screen.findByText("Recovered Guest")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0]?.[0] ?? "")).toContain("/bookings?");
  });

  it("keeps the newest result when an earlier search resolves late", async () => {
    const staleBooking = makeBooking({ id: "SB-2001", name: "Stale A Person" });
    const freshBooking = makeBooking({ id: "SB-2002", name: "Fresh AB Person" });

    let resolveSlow: ((response: Response) => void) | undefined;
    const slowResponse = new Promise<Response>((resolve) => {
      resolveSlow = resolve;
    });
    const fetchMock = vi.fn((url: string) => {
      const q = new URL(url).searchParams.get("q") ?? "";
      if (q === "a") return slowResponse; // 900ms-style delayed response
      if (q === "ab") return Promise.resolve(jsonResponse(makeList([freshBooking])));
      return Promise.resolve(jsonResponse(makeList([makeBooking()])));
    });
    vi.stubGlobal("fetch", fetchMock as unknown as typeof fetch);

    const renderExplorer = () => (
      <BookingsExplorer
        tours={tours}
        initialData={makeList([makeBooking()])}
        initialError={null}
        createdId={null}
      />
    );
    const { rerender } = render(renderExplorer());
    expect(screen.getByText("Maya Chen")).toBeInTheDocument();

    // URL moves to ?q=a — the slow request starts.
    nav.paramsString = "q=a";
    rerender(renderExplorer());
    // URL moves again to ?q=ab before "a" lands — the fast request wins.
    nav.paramsString = "q=ab";
    rerender(renderExplorer());

    expect(await screen.findByText("Fresh AB Person")).toBeInTheDocument();

    // The stale "a" response finally arrives; it must be ignored.
    await act(async () => {
      resolveSlow!(jsonResponse(makeList([staleBooking])));
    });

    expect(screen.queryByText("Stale A Person")).not.toBeInTheDocument();
    expect(screen.getByText("Fresh AB Person")).toBeInTheDocument();
  });

  it("keeps a filter click made while the search debounce is still pending", async () => {
    const fetchMock: FetchMock = vi.fn(async () =>
      jsonResponse(makeList([makeBooking({ name: "Race Guest" })])),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <BookingsExplorer
        tours={tours}
        initialData={makeList([makeBooking()])}
        initialError={null}
        createdId={null}
      />,
    );

    fireEvent.change(screen.getByLabelText(/Search guest/), { target: { value: "Race" } });
    // Click a status tab before the 250ms debounce fires.
    fireEvent.click(screen.getByRole("tab", { name: /Pending/ }));

    // One list request carrying both the typed search and the status
    // (the other calls are the per-status count requests for the search).
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const firstUrl = requestedUrls(fetchMock)[0]!;
    expect(firstUrl.searchParams.get("q")).toBe("Race");
    expect(firstUrl.searchParams.get("status")).toBe("Pending");
    expect(window.location.search).toContain("status=Pending");

    // The old debounce timer must not fire afterwards and wipe the status:
    // no request may ever go out without a status.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 320));
    });
    expect(requestedUrls(fetchMock).every((u) => u.searchParams.has("status"))).toBe(true);
    expect(window.location.search).toContain("q=Race");
    expect(window.location.search).toContain("status=Pending");
  });

  it("clears filters while keeping sorting and pushes a history entry", async () => {
    nav.paramsString = "q=Maya&status=Pending&sort=oldest";
    const fetchMock: FetchMock = vi.fn(async () =>
      jsonResponse(makeList([makeBooking()])),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <BookingsExplorer
        tours={tours}
        initialData={makeList([makeBooking()])}
        initialError={null}
        createdId={null}
      />,
    );

    // Mount sends the count requests for the search; ignore them.
    const beforeClear = fetchMock.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: /Clear filters/ }));

    await vi.waitFor(() => expect(fetchMock.mock.calls.length).toBeGreaterThan(beforeClear));
    const cleared = requestedUrls(fetchMock)[beforeClear]!;
    expect(cleared.searchParams.get("q")).toBeNull();
    expect(cleared.searchParams.get("status")).toBeNull();
    expect(cleared.searchParams.get("sort")).toBe("oldest");
    expect(cleared.searchParams.get("page")).toBe("1");
    // New history entry (not replace), retaining the sort in the URL.
    expect(window.location.search).toBe("?sort=oldest");

    // Back returns to the filtered view that was on screen before clearing.
    nav.paramsString = "q=Maya&status=Pending&sort=oldest";
    window.history.pushState(null, "", "/bookings?q=Maya&status=Pending&sort=oldest");
    await act(async () => {
      window.dispatchEvent(new PopStateEvent("popstate"));
    });

    await vi.waitFor(() =>
      expect(
        requestedUrls(fetchMock)
          .slice(beforeClear + 1)
          .some(
            (u) =>
              u.searchParams.get("q") === "Maya" &&
              u.searchParams.get("status") === "Pending" &&
              u.searchParams.get("sort") === "oldest",
          ),
      ).toBe(true),
    );
    expect(screen.getByLabelText(/Search guest/)).toHaveValue("Maya");
  });

  it("scopes the tab counts to the selected tour, not the global totals", async () => {
    nav.paramsString = "tour=iceland";
    const totals: Record<string, number> = {
      Confirmed: 2,
      Pending: 2,
      Cancelled: 2,
    };
    const fetchMock: FetchMock = vi.fn(async (url: string) => {
      const status = new URL(url).searchParams.get("status") ?? "";
      // The API's own counts stay global; only `total` is tour-scoped.
      return jsonResponse(makeList([], { total: totals[status] ?? 6 }));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <BookingsExplorer
        tours={tours}
        initialData={makeList([makeBooking()], {
          counts: { All: 36, Confirmed: 24, Pending: 8, Cancelled: 4 },
        })}
        initialError={null}
        createdId={null}
      />,
    );

    // Iceland has 6 bookings in the seed: 2 confirmed, 2 pending, 2 cancelled.
    // The tab exists straight away; wait for the scoped counts to land.
    await vi.waitFor(() =>
      expect(screen.getByRole("tab", { name: /All/ })).toHaveTextContent("6"),
    );
    expect(screen.getByRole("tab", { name: /Confirmed/ })).toHaveTextContent("2");
    expect(screen.getByRole("tab", { name: /Pending/ })).toHaveTextContent("2");
    expect(screen.getByRole("tab", { name: /Cancelled/ })).toHaveTextContent("2");
    expect(screen.getByRole("tab", { name: /All/ })).not.toHaveTextContent("36");
  });

  it("scopes the tab counts to the search, so an empty search shows zeros", async () => {
    nav.paramsString = "q=viplove";
    const fetchMock: FetchMock = vi.fn(async () =>
      // Nothing matches; the API's own counts stay global.
      jsonResponse(makeList([], { total: 0 })),
    );
    vi.stubGlobal("fetch", fetchMock);

    render(
      <BookingsExplorer
        tours={tours}
        initialData={makeList([], {
          total: 0,
          counts: { All: 36, Confirmed: 24, Pending: 8, Cancelled: 4 },
        })}
        initialError={null}
        createdId={null}
      />,
    );

    await vi.waitFor(() =>
      expect(screen.getByRole("tab", { name: /Pending/ })).toHaveTextContent("0"),
    );
    expect(screen.getByRole("tab", { name: /All/ })).toHaveTextContent("0");
    expect(screen.getByRole("tab", { name: /Pending/ })).not.toHaveTextContent("8");
    // Every count request carries the search.
    expect(requestedUrls(fetchMock).every((u) => u.searchParams.get("q") === "viplove")).toBe(true);
  });

  it("hides Clear filters for a search on its own and shows it once a filter is on", async () => {
    nav.paramsString = "q=viplove";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => jsonResponse(makeList([makeBooking()]))),
    );

    render(
      <BookingsExplorer
        tours={tours}
        initialData={makeList([makeBooking()])}
        initialError={null}
        createdId={null}
      />,
    );

    expect(screen.queryByRole("button", { name: /Clear filters/ })).not.toBeInTheDocument();
    // The search box keeps its own clear (×) control.
    expect(screen.getByLabelText(/Search guest/)).toHaveValue("viplove");

    fireEvent.click(screen.getByRole("tab", { name: /Pending/ }));
    expect(await screen.findByRole("button", { name: /Clear filters/ })).toBeInTheDocument();
  });

  it("does not send the list request twice for the selected status's count", async () => {
    const totals: Record<string, number> = { Confirmed: 3, Pending: 2, Cancelled: 1 };
    const fetchMock: FetchMock = vi.fn(async (url: string) => {
      const status = new URL(url).searchParams.get("status") ?? "";
      return jsonResponse(makeList([makeBooking()], { total: totals[status] ?? 6 }));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <BookingsExplorer
        tours={tours}
        initialData={makeList([makeBooking()])}
        initialError={null}
        createdId={null}
      />,
    );

    // Search and status change together (filter clicked before the debounce).
    fireEvent.change(screen.getByLabelText(/Search guest/), { target: { value: "viplove" } });
    fireEvent.click(screen.getByRole("tab", { name: /Pending/ }));

    await vi.waitFor(() =>
      expect(screen.getByRole("tab", { name: /All/ })).toHaveTextContent("6"),
    );
    expect(screen.getByRole("tab", { name: /Confirmed/ })).toHaveTextContent("3");
    expect(screen.getByRole("tab", { name: /Pending/ })).toHaveTextContent("2");
    expect(screen.getByRole("tab", { name: /Cancelled/ })).toHaveTextContent("1");

    // 1 list request (Pending) + counts for the other two statuses only.
    const sent = requestedUrls(fetchMock).map((u) => u.searchParams.get("status"));
    expect(sent).toHaveLength(3);
    expect(sent.filter((st) => st === "Pending")).toHaveLength(1);
    expect(sent).toEqual(expect.arrayContaining(["Pending", "Confirmed", "Cancelled"]));
  });

  it("takes the selected status's count from the server-rendered list on page load", async () => {
    nav.paramsString = "q=viplove&status=Pending";
    const totals: Record<string, number> = { Confirmed: 3, Cancelled: 1 };
    const fetchMock: FetchMock = vi.fn(async (url: string) => {
      const status = new URL(url).searchParams.get("status") ?? "";
      return jsonResponse(makeList([], { total: totals[status] ?? 99 }));
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <BookingsExplorer
        tours={tours}
        initialData={makeList([makeBooking()], { total: 2 })}
        initialError={null}
        createdId={null}
      />,
    );

    await vi.waitFor(() =>
      expect(screen.getByRole("tab", { name: /All/ })).toHaveTextContent("6"),
    );
    expect(screen.getByRole("tab", { name: /Pending/ })).toHaveTextContent("2");
    const sent = requestedUrls(fetchMock).map((u) => u.searchParams.get("status"));
    expect(sent.sort()).toEqual(["Cancelled", "Confirmed"]);
  });
});
