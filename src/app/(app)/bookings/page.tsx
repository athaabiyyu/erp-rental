import { PagePlaceholder } from "@/components/page-placeholder";
import { requireUser } from "@/lib/session";

export default async function BookingsPage() {
  await requireUser();
  return <PagePlaceholder href="/bookings" />;
}
