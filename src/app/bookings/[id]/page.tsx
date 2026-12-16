import { BookingDetailsFlow } from "@/components/bookings/BookingDetailsFlow";
import { getBookingDetail } from "@/lib/get-booking-detail";

// Full-page version - refresh / shared link. Clicks inside the app
// get intercepted into the drawer instead (see @modal).
export default async function BookingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { booking, tour } = await getBookingDetail(id);
  return <BookingDetailsFlow booking={booking} tour={tour} mode="page" />;
}
