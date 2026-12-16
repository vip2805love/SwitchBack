import { BookingDetailsFlow } from "@/components/bookings/BookingDetailsFlow";
import { getBookingDetail } from "@/lib/get-booking-detail";

// Drawer version of booking details. Refresh falls back to the page.
export default async function BookingDetailModalPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { booking, tour } = await getBookingDetail(id);
  return <BookingDetailsFlow booking={booking} tour={tour} mode="drawer" />;
}
