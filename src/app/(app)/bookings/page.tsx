import { Suspense } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchBox } from "@/components/data/search-box";
import { BookingFormDialog } from "@/features/bookings/booking-form";
import { BookingFilters, BookingPagination } from "@/features/bookings/booking-nav";
import { BookingTable } from "@/features/bookings/booking-table";
import { parseBookingParams } from "@/features/bookings/params";
import { listBookings, listCustomerOptions } from "@/features/bookings/queries";
import type { SearchParams } from "@/lib/pagination";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Booking | ERP Rental, Travel & Tour" };

const BASE_PATH = "/bookings";

export default async function BookingsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireUser();

  const params = parseBookingParams(await searchParams);
  const [{ items, total, page, totalPages }, customers] = await Promise.all([
    listBookings(params),
    listCustomerOptions(),
  ]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Suspense>
          <SearchBox placeholder="Cari kode, customer, atau tujuan..." />
        </Suspense>
        <BookingFormDialog customers={customers}>
          <Button>
            <Plus className="h-4 w-4" />
            Tambah Booking
          </Button>
        </BookingFormDialog>
      </div>

      <BookingFilters basePath={BASE_PATH} params={params} />

      <Card>
        <BookingTable
          items={items}
          customers={customers}
          hasFilter={params.q !== "" || params.status !== "semua" || params.service !== "semua"}
        />
      </Card>

      <BookingPagination basePath={BASE_PATH} params={params} page={page} totalPages={totalPages} total={total} />
    </div>
  );
}