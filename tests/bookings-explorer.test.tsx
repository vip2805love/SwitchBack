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

afterEach(() => {
  nav.paramsString = "";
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
    expect(await screen.findByRole("tab", { name: /All/ })).toHaveTextContent("6");
    expect(screen.getByRole("tab", { name: /Confirmed/ })).toHaveTextContent("2");
    expect(screen.getByRole("tab", { name: /Pending/ })).toHaveTextContent("2");
    expect(screen.getByRole("tab", { name: /Cancelled/ })).toHaveTextContent("2");
    expect(screen.getByRole("tab", { name: /All/ })).not.toHaveTextContent("36");
  });
});
