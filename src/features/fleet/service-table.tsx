import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { DeleteServiceButton } from "./delete-service-button";
import type { VehicleOption } from "./queries";
import { ServiceFormDialog } from "./service-form-dialog";
import type { ServiceRow, ServiceVendorOption } from "./service-queries";

export function ServiceTable({
     items,
     vehicles,
     vendors,
     hasFilter,
}: {
     items: ServiceRow[];
     vehicles: VehicleOption[];
     vendors: ServiceVendorOption[];
     hasFilter: boolean;
}) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    {hasFilter
                         ? "Belum ada catatan servis untuk kendaraan ini."
                         : "Belum ada catatan servis. Klik Tambah Servis untuk mulai."}
               </p>
          );
     }

     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Tanggal</TableHead>
                         <TableHead>Kendaraan</TableHead>
                         <TableHead>Deskripsi</TableHead>
                         <TableHead>Bengkel</TableHead>
                         <TableHead className="text-right">Odometer</TableHead>
                         <TableHead className="text-right">Biaya</TableHead>
                         <TableHead>Servis berikutnya</TableHead>
                         <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((s) => (
                         <TableRow key={s.id}>
                              <TableCell className="whitespace-nowrap text-sm">{formatTanggal(s.serviceDate)}</TableCell>
                              <TableCell className="whitespace-nowrap text-sm">{s.vehicleLabel}</TableCell>
                              <TableCell>
                                   <p className="max-w-[16rem] text-sm">{s.description}</p>
                                   {s.notes && <p className="max-w-[16rem] text-xs text-muted-foreground">{s.notes}</p>}
                              </TableCell>
                              <TableCell className="text-sm">{s.vendorName || "-"}</TableCell>
                              <TableCell className="whitespace-nowrap text-right text-sm">
                                   {s.odometerKm ? `${Number(s.odometerKm).toLocaleString("id-ID")} km` : "-"}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-right font-medium">{formatRupiah(BigInt(s.amount))}</TableCell>
                              <TableCell className="whitespace-nowrap text-sm">
                                   {s.nextServiceDate ? formatTanggal(s.nextServiceDate) : "-"}
                              </TableCell>
                              <TableCell>
                                   <div className="flex justify-end gap-1">
                                        <ServiceFormDialog service={s} vehicles={vehicles} vendors={vendors}>
                                             <Button variant="ghost" size="sm">
                                                  <Pencil className="h-4 w-4" />
                                                  Ubah
                                             </Button>
                                        </ServiceFormDialog>
                                        <DeleteServiceButton id={s.id} label={`${s.vehicleLabel} - ${s.description}`} />
                                   </div>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}