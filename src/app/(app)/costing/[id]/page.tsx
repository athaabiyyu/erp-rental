import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatRupiah } from "@/lib/format";
import { formatMarginBp } from "@/lib/cost-calc";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { getPaymentBankOptions } from "@/features/payments/queries";
import { CostFormDialog } from "@/features/costing/cost-form-dialog";
import { CostTable } from "@/features/costing/cost-table";
import { getBookingCosting, getCostVendorOptions } from "@/features/costing/queries";

function Stat({ label, value, negative }: { label: string; value: string; negative?: boolean }) {
     return (
          <Card className="p-4">
               <p className="text-xs text-muted-foreground">{label}</p>
               <p className={cn("mt-1 text-lg font-semibold", negative && "text-red-600")}>{value}</p>
          </Card>
     );
}

export default async function BookingCostingPage({ params }: { params: Promise<{ id: string }> }) {
     await requireUser();
     const { id } = await params;

     const [data, vendors, banks] = await Promise.all([
          getBookingCosting(id),
          getCostVendorOptions(),
          getPaymentBankOptions(),
     ]);
     if (!data) notFound();

     const { booking, summary, items, invoiceCodes } = data;
     const loss = summary.profit < BigInt(0);

     return (
          <div className="space-y-4">
               <Link href="/costing" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
                    <ArrowLeft className="h-4 w-4" />
                    Kembali ke Biaya & HPP
               </Link>

               <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                         <h1 className="text-2xl font-semibold">{booking.code}</h1>
                         <p className="text-sm text-muted-foreground">
                              {booking.customerName} - {booking.destination}
                         </p>
                    </div>
                    <CostFormDialog bookingId={booking.id} vendors={vendors} banks={banks}>
                         <Button>
                              <Plus className="h-4 w-4" />
                              Tambah Biaya
                         </Button>
                    </CostFormDialog>
               </div>

               <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <Stat label="Pendapatan (tanpa PPN)" value={formatRupiah(summary.revenue)} />
                    <Stat label="Total HPP" value={formatRupiah(summary.cost)} />
                    <Stat label="Laba kotor" value={formatRupiah(summary.profit)} negative={loss} />
                    <Stat label="Margin" value={formatMarginBp(summary.marginBp)} negative={loss} />
                    <Stat label="Utang belum lunas" value={formatRupiah(summary.unpaid)} />
               </div>

               <p className="text-xs text-muted-foreground">
                    {invoiceCodes.length > 0
                         ? `Pendapatan dari invoice TERBIT: ${invoiceCodes.join(", ")}.`
                         : "Booking ini belum punya invoice TERBIT, jadi pendapatan 0 dan margin tampil -."}
               </p>

               <Card className="overflow-hidden">
                    <CostTable items={items} bookingId={booking.id} vendors={vendors} banks={banks} />
               </Card>
          </div>
     );
}