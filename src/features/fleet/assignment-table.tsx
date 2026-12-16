import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatTanggal } from "@/lib/format";
import { AssignmentFormDialog } from "./assignment-form-dialog";
import { DeleteAssignmentButton } from "./delete-assignment-button";
import type { AssignmentRow, BookingOption, DriverOption, VehicleOption } from "./queries";

export function AssignmentTable({
     items,
     bookings,
     vehicles,
     drivers,
}: {
     items: AssignmentRow[];
     bookings: BookingOption[];
     vehicles: VehicleOption[];
     drivers: DriverOption[];
}) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    Belum ada penugasan. Klik Tambah Penugasan untuk mulai.
               </p>
          );
     }

     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Booking</TableHead>
                         <TableHead>Kendaraan</TableHead>
                         <TableHead>Driver</TableHead>
                         <TableHead>Tanggal</TableHead>
                         <TableHead>Catatan</TableHead>
                         <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((a) => (
                         <TableRow key={a.id}>
                              <TableCell>
                                   <p className="font-medium">{a.bookingCode}</p>
                                   <p className="text-xs text-muted-foreground">{a.customerName}</p>
                              </TableCell>
                              <TableCell className="text-sm">{a.vehicleLabel || "-"}</TableCell>
                              <TableCell className="text-sm">{a.driverName || "-"}</TableCell>
                              <TableCell className="whitespace-nowrap text-sm">
                                   {formatTanggal(a.startDate)}
                                   <span className="text-muted-foreground"> s/d </span>
                                   {formatTanggal(a.endDate)}
                              </TableCell>
                              <TableCell>
                                   <p className="line-clamp-2 max-w-[14rem] text-sm">{a.notes || "-"}</p>
                              </TableCell>
                              <TableCell>
                                   <div className="flex justify-end gap-1">
                                        <AssignmentFormDialog assignment={a} bookings={bookings} vehicles={vehicles} drivers={drivers}>
                                             <Button variant="ghost" size="sm">
                                                  <Pencil className="h-4 w-4" />
                                                  Ubah
                                             </Button>
                                        </AssignmentFormDialog>
                                        <DeleteAssignmentButton id={a.id} label={`${a.bookingCode} (${a.vehicleLabel || a.driverName})`} />
                                   </div>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}