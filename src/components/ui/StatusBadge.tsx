import type { BookingStatus } from "@/lib/types";

// status -> pill colours
const STATUS_STYLES: Record<BookingStatus, string> = {
  Confirmed: "bg-confirmed-bg text-confirmed-text",
  Pending: "bg-pending-bg text-pending-text",
  Cancelled: "bg-cancelled-bg text-cancelled-text",
};

const DOT_STYLES: Record<BookingStatus, string> = {
  Confirmed: "bg-confirmed-text",
  Pending: "bg-pending-text",
  Cancelled: "bg-cancelled-text",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${STATUS_STYLES[status]}`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${DOT_STYLES[status]}`} />
      {status}
    </span>
  );
}
