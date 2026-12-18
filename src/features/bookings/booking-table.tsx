import Link from "next/link";
import { CalendarDays, FilePlus, Pencil, Receipt } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BookingStatusBadge, ServiceTypeBadge } from "@/components/data/status-badge";
import { dateToInputValue } from "@/lib/date-input";
import { formatTanggal } from "@/lib/format";
import { SERVICE_TYPE_LABEL } from "@/lib/validations/booking";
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

function ServiceLabel({ booking }: { booking: BookingRow }) {
     return (
          <div className="space-y-1">
               <ServiceTypeBadge type={booking.serviceType} />
               {(booking.serviceType === "OTHER" ||
                    booking.serviceName !== SERVICE_TYPE_LABEL[booking.serviceType]) && (
                    <p className="text-sm">{booking.serviceName}</p>
               )}
          </div>
     );
}

function BookingActions({
     booking,
     customers,
     serviceOptions,
     mobile = false,
}: {
     booking: BookingRow;
     customers: CustomerOption[];
     serviceOptions: { name: string; serviceType: BookingFormData["serviceType"] }[];
     mobile?: boolean;
}) {
     const buttonClass = "h-8 px-2 text-xs";
     const iconClass = "h-3.5 w-3.5";

     return (
          <div className={cn("flex items-center gap-1", mobile ? "justify-between" : "justify-end")}>
               <BookingFormDialog
                    booking={toFormData(booking)}
                    customers={customers}
                    serviceOptions={serviceOptions}
               >
                    <Button variant="ghost" size="sm" className={buttonClass}>
                         <Pencil className={iconClass} />
                         Ubah
                    </Button>
               </BookingFormDialog>
               {booking.status !== "DIBATALKAN" && (
                    <Link
                         href={`/invoices/quotations/new?bookingId=${booking.id}`}
                         className={cn(buttonVariants({ variant: "ghost", size: "sm" }), buttonClass)}
                    >
                         <FilePlus className={iconClass} />
                         Quotation
                    </Link>
               )}
               <Link
                    href={`/costing/${booking.id}`}
                    className={cn(buttonVariants({ variant: "ghost", size: "sm" }), buttonClass)}
               >
                    <Receipt className={iconClass} />
                    Biaya
               </Link>
               <DeleteBookingButton id={booking.id} code={booking.code} iconOnly={mobile} />
          </div>
     );
}

export function BookingTable({
     items,
     customers,
     serviceOptions,
     hasFilter,
}: {
     items: BookingRow[];
     customers: CustomerOption[];
     serviceOptions: { name: string; serviceType: BookingFormData["serviceType"] }[];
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
          <>
               <div className="hidden md:block">
                    <Table className="min-w-[900px]">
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
                              {items.map((booking) => (
                                   <TableRow key={booking.id}>
                                        <TableCell className="whitespace-nowrap font-mono text-xs font-medium">
                                             {booking.code}
                                        </TableCell>
                                        <TableCell className="font-medium">{booking.customer.name}</TableCell>
                                        <TableCell><ServiceLabel booking={booking} /></TableCell>
                                        <TableCell className="whitespace-nowrap text-xs">
                                             <p>{formatTanggal(booking.startDate)}</p>
                                             <p className="text-muted-foreground">s/d {formatTanggal(booking.endDate)}</p>
                                        </TableCell>
                                        <TableCell>
                                             <p className="line-clamp-2 max-w-[14rem] text-sm">{booking.destination}</p>
                                        </TableCell>
                                        <TableCell><BookingStatusBadge status={booking.status} /></TableCell>
                                        <TableCell>
                                             <BookingActions
                                                  booking={booking}
                                                  customers={customers}
                                                  serviceOptions={serviceOptions}
                                             />
                                        </TableCell>
                                   </TableRow>
                              ))}
                         </TableBody>
                    </Table>
               </div>

               <div className="space-y-3 p-3 md:hidden">
                    {items.map((booking) => (
                         <Card key={booking.id} className="space-y-2.5 rounded-xl p-3 shadow-none">
                              <div className="flex items-start justify-between gap-2">
                                   <p className="font-mono text-xs font-medium">{booking.code}</p>
                                   <BookingStatusBadge status={booking.status} />
                              </div>
                              <div className="flex items-start justify-between gap-2">
                                   <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold">{booking.customer.name}</p>
                                        <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{booking.destination}</p>
                                   </div>
                                   <div className="shrink-0 text-right">
                                        <ServiceTypeBadge type={booking.serviceType} />
                                        {(booking.serviceType === "OTHER" ||
                                             booking.serviceName !== SERVICE_TYPE_LABEL[booking.serviceType]) && (
                                             <p className="mt-1 max-w-28 truncate text-[10px] text-muted-foreground">
                                                  {booking.serviceName}
                                             </p>
                                        )}
                                   </div>
                              </div>
                              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                   <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                                   <span>{formatTanggal(booking.startDate)} s/d {formatTanggal(booking.endDate)}</span>
                              </p>
                              <div className="border-t pt-1.5">
                                   <BookingActions
                                        booking={booking}
                                        customers={customers}
                                        serviceOptions={serviceOptions}
                                        mobile
                                   />
                              </div>
                         </Card>
                    ))}
               </div>
          </>
     );
}