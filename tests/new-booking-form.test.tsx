import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NewBookingForm } from "@/components/bookings/NewBookingForm";
import { makeBooking, tours } from "./fixtures";

// next/image renders a plain <img> under jsdom.
vi.mock("next/image", () => ({
  default: (props: Record<string, unknown>) => {
    const { src, alt, ...rest } = props as { src: string; alt?: string };
    return <img src={src} alt={alt ?? ""} {...rest} />;
  },
}));

type FetchMock = ReturnType<typeof vi.fn>;

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

function renderForm() {
  const onSuccess = vi.fn();
  const onCancel = vi.fn();
  render(
    <NewBookingForm initialTours={tours} onSuccess={onSuccess} onCancel={onCancel} />,
  );
  return { onSuccess, onCancel, user: userEvent.setup() };
}

async function fillValidGuest(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/Full name/), "Lena Ortiz");
  await user.type(screen.getByLabelText(/Email address/), "lena.ortiz@example.com");
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("NewBookingForm", () => {
  it("starts blank with 1 rider on the first available tour and creates a booking", async () => {
    const fetchMock: FetchMock = vi.fn(async () =>
      jsonResponse(201, makeBooking({
        id: "SB-1085",
        name: "Lena Ortiz",
        email: "lena.ortiz@example.com",
        riders: 2,
        status: "Pending",
        totalEUR: 4980,
      })),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { onSuccess, user } = renderForm();

    // Brief defaults: empty fields, first available tour (Dolomites).
    expect(screen.getByLabelText(/Full name/)).toHaveValue("");
    expect(screen.getByLabelText(/Riders/)).toHaveValue("1");
    expect(screen.getByRole("button", { name: /Dolomites High Passes/ })).toBeInTheDocument();

    await fillValidGuest(user);
    await user.selectOptions(screen.getByLabelText(/Riders/), "2");
    // Line item and total both read €4,980 for 2 riders.
    expect(screen.getAllByText("€4,980")).toHaveLength(2);

    await user.click(screen.getByRole("button", { name: "Create booking" }));

    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(onSuccess.mock.calls[0]?.[0] ?? {}).toMatchObject({ id: "SB-1085", status: "Pending" });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain("/bookings");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>)["Idempotency-Key"]).toBeTruthy();
    expect(JSON.parse(String(init.body))).toEqual({
      tourId: "dolomites",
      name: "Lena Ortiz",
      email: "lena.ortiz@example.com",
      riders: 2,
    });
  });

  it("shows the capacity error live and disables submit when overbooking", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const { user } = renderForm();
    await fillValidGuest(user);

    // Dolomites has 3 spots left; 4 riders must be refused pre-submit.
    await user.selectOptions(screen.getByLabelText(/Riders/), "4");

    expect(screen.getByText(/Only 3 spots left\. Choose 1–3 riders\./)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Create booking" })).toBeDisabled();
    // Draft is untouched.
    expect(screen.getByLabelText(/Full name/)).toHaveValue("Lena Ortiz");
  });

  it("keeps the draft and applies fresh availability on a server 409", async () => {
    const fetchMock: FetchMock = vi.fn(async () =>
      jsonResponse(409, {
        error: "Availability has changed.",
        remaining: 1,
        fields: { riders: "Only 1 spot left. Choose 1 rider." },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    const { onSuccess, user } = renderForm();
    await fillValidGuest(user);
    await user.selectOptions(screen.getByLabelText(/Riders/), "2");

    await user.click(screen.getByRole("button", { name: "Create booking" }));

    expect(await screen.findByText(/Only 1 spot left/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Full name/)).toHaveValue("Lena Ortiz");
    expect(screen.getByLabelText(/Email address/)).toHaveValue("lena.ortiz@example.com");
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("keeps the draft on a 503 and retries safely with the same idempotency key", async () => {
    const fetchMock: FetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse(503, { error: "The booking could not be saved. Try again." }),
      )
      .mockResolvedValueOnce(
        jsonResponse(201, makeBooking({ id: "SB-1085", name: "Lena Ortiz" })),
      );
    vi.stubGlobal("fetch", fetchMock);
    const { onSuccess, user } = renderForm();
    await fillValidGuest(user);

    await user.click(screen.getByRole("button", { name: "Create booking" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not be saved/i);
    expect(screen.getByLabelText(/Full name/)).toHaveValue("Lena Ortiz");
    expect(onSuccess).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Create booking" }));
    await vi.waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));

    const keys = fetchMock.mock.calls.map(
      (call) => (call[1] as RequestInit).headers as Record<string, string>,
    );
    expect(keys[0]!["Idempotency-Key"]).toBe(keys[1]!["Idempotency-Key"]);
  });

  it("validates empty guest fields on submit and focuses the first error", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const { user } = renderForm();

    await user.click(screen.getByRole("button", { name: "Create booking" }));

    expect(await screen.findByText(/Use a name of 1–80 characters\./)).toBeInTheDocument();
    expect(screen.getByText(/Enter a valid email address\./)).toBeInTheDocument();
    expect(screen.getByLabelText(/Full name/)).toHaveFocus();
  });
});
