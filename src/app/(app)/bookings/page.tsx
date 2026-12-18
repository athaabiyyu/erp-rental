import { Suspense } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchBox } from "@/components/data/search-box";
import { BookingFormDialog } from "@/features/bookings/booking-form";
import { BookingFilters, BookingPagination } from "@/features/bookings/booking-nav";
import { BookingTable } from "@/features/bookings/booking-table";
import { parseBookingParams } from "@/features/bookings/params";
import { listBookings, listCustomerOptions, listServiceOptions } from "@/features/bookings/queries";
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
  const [{ items, total, page, totalPages }, customers, serviceOptions] = await Promise.all([
    listBookings(params),
    listCustomerOptions(),
    listServiceOptions(),
  ]);

  return (
    <div className="space-y-4 pb-24 md:pb-0">
      <div className="hidden items-center justify-between gap-4 md:flex">
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-semibold">Daftar Booking</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola pemesanan sewa mobil, travel antar kota, dan paket tour dalam satu tempat.
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <div className="w-40 lg:w-64">
            <Suspense>
              <SearchBox placeholder="Cari kode, customer, layanan, atau tujuan..." />
            </Suspense>
          </div>
          <BookingFormDialog customers={customers} serviceOptions={serviceOptions}>
            <Button className="h-9">
              <Plus className="h-4 w-4" />
              Tambah Booking
            </Button>
          </BookingFormDialog>
        </div>
      </div>

      <div className="hidden items-center justify-between gap-3 md:flex">
        <BookingFilters basePath={BASE_PATH} params={params} mode="desktop" />
        <p className="whitespace-nowrap text-xs text-muted-foreground">{total} booking</p>
      </div>

      <div className="flex items-center gap-2 md:hidden">
        <div className="min-w-0 flex-1">
          <Suspense>
            <SearchBox placeholder="Cari kode, customer, layanan, atau tujuan..." />
          </Suspense>
        </div>
        <BookingFilters basePath={BASE_PATH} params={params} mode="mobile" />
      </div>
      <p className="text-xs text-muted-foreground md:hidden">{total} booking</p>

      <div className="md:hidden">
        <BookingFormDialog customers={customers} serviceOptions={serviceOptions}>
          <Button className="fixed bottom-4 right-4 z-20 h-12 rounded-full px-5 shadow-lg">
            <Plus className="h-5 w-5" />
            Tambah Booking
          </Button>
        </BookingFormDialog>
      </div>

      <Card className="overflow-hidden border-0 bg-transparent shadow-none md:border md:bg-card md:shadow-sm">
        <BookingTable
          items={items}
          customers={customers}
          serviceOptions={serviceOptions}
          hasFilter={params.q !== "" || params.service !== "semua"}
        />
        <div className="border-t bg-transparent px-0 py-2 md:bg-muted/50 md:px-3">
          <BookingPagination basePath={BASE_PATH} params={params} page={page} totalPages={totalPages} />
        </div>
      </Card>
    </div>
  );
}