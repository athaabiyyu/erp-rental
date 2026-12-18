import Link from "next/link";
import { FilePlus, Pencil, Receipt } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BookingStatusBadge, ServiceTypeBadge } from "@/components/data/status-badge";
import { dateToInputValue } from "@/lib/date-input";
import { formatTanggal } from "@/lib/format";
import { BookingFormDialog, type BookingFormData, type CustomerOption } from "./booking-form";
import { DeleteBookingButton } from "./delete-booking-button";
import type { BookingRow } from "./queries";

function toFormData(b: BookingRow): BookingFormData {
     return {
          id: b.id,
          customerId: b.customerId,
          customerName: b.customer.name,
          serviceType: b.serviceType,
          serviceName: b.serviceName,
          startDate: dateToInputValue(b.startDate),
          endDate: dateToInputValue(b.endDate),
          destination: b.destination,
          status: b.status,
          notes: b.notes ?? "",
     };
}

export function BookingTable({
     items,
     customers,
     serviceNames,
     hasFilter,
}: {
     items: BookingRow[];
     customers: CustomerOption[];
     serviceNames: string[];
     hasFilter: boolean;
}) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    {hasFilter ? "Tidak ada booking yang cocok." : "Belum ada booking. Klik Tambah Booking untuk mulai."}
               </p>
          );
     }

     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Kode</TableHead>
                         <TableHead>Customer</TableHead>
                         <TableHead>Layanan</TableHead>
                         <TableHead>Tanggal</TableHead>
                         <TableHead>Tujuan</TableHead>
                         <TableHead>Status</TableHead>
                         <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((b) => (
                         <TableRow key={b.id}>
                              <TableCell className="font-medium">{b.code}</TableCell>
                              <TableCell>{b.customer.name}</TableCell>
                              <TableCell>
                                   <div className="space-y-1">
                                        <ServiceTypeBadge type={b.serviceType} />
                                        <p className="text-sm">{b.serviceName}</p>
                                   </div>
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-sm">
                                   {formatTanggal(b.startDate)}
                                   <span className="text-muted-foreground"> s/d </span>
                                   {formatTanggal(b.endDate)}
                              </TableCell>
                              <TableCell>
                                   <p className="line-clamp-2 max-w-[16rem] text-sm">{b.destination}</p>
                              </TableCell>
                              <TableCell>
                                   <BookingStatusBadge status={b.status} />
                              </TableCell>
                              <TableCell>
                                   <div className="flex justify-end gap-1">
                                        <BookingFormDialog
                                             booking={toFormData(b)}
                                             customers={customers}
                                             serviceNames={serviceNames}
                                        >
                                             <Button variant="ghost" size="sm">
                                                  <Pencil className="h-4 w-4" />
                                                  Ubah
                                             </Button>
                                        </BookingFormDialog>
                                        {b.status !== "DIBATALKAN" && (
                                             <Link
                                                  href={`/invoices/quotations/new?bookingId=${b.id}`}
                                                  className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                                             >
                                                  <FilePlus className="h-4 w-4" />
                                                  Quotation
                                             </Link>
                                        )}
                                        <Link
                                             href={`/costing/${b.id}`}
                                             className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                                        >
                                             <Receipt className="h-4 w-4" />
                                             Biaya
                                        </Link>
                                        <DeleteBookingButton id={b.id} code={b.code} />
                                   </div>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}