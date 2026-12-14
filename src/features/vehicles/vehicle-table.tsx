import { Pencil } from "lucide-react";
import type { Vehicle } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { VehicleStatusBadge } from "@/components/data/status-badge";
import { ToggleActiveButton } from "@/components/data/toggle-active-button";
import { dateToInputValue } from "@/lib/date-input";
import { formatTanggal } from "@/lib/format";
import { setVehicleActive } from "./actions";
import { VehicleFormDialog, type VehicleFormData } from "./vehicle-form";

function toFormData(vehicle: Vehicle): VehicleFormData {
     return {
          id: vehicle.id,
          plate: vehicle.plate,
          model: vehicle.model,
          year: vehicle.year?.toString() ?? "",
          capacity: vehicle.capacity?.toString() ?? "",
          status: vehicle.status,
          taxDueDate: dateToInputValue(vehicle.taxDueDate),
          stnkDueDate: dateToInputValue(vehicle.stnkDueDate),
          kirDueDate: dateToInputValue(vehicle.kirDueDate),
          insuranceDueDate: dateToInputValue(vehicle.insuranceDueDate),
          notes: vehicle.notes ?? "",
     };
}

export function VehicleTable({ items, hasFilter }: { items: Vehicle[]; hasFilter: boolean }) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    {hasFilter ? "Tidak ada kendaraan yang cocok." : "Belum ada kendaraan. Klik Tambah Kendaraan untuk mulai."}
               </p>
          );
     }

     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Kendaraan</TableHead>
                         <TableHead>Kapasitas</TableHead>
                         <TableHead>Status</TableHead>
                         <TableHead>Jatuh tempo</TableHead>
                         <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((vehicle) => {
                         const docs: [string, Date | null][] = [
                              ["Pajak", vehicle.taxDueDate],
                              ["STNK", vehicle.stnkDueDate],
                              ["KIR", vehicle.kirDueDate],
                              ["Asuransi", vehicle.insuranceDueDate],
                         ];
                         const filled = docs.filter(([, date]) => date !== null);

                         return (
                              <TableRow key={vehicle.id}>
                                   <TableCell>
                                        <p className="font-medium">{vehicle.plate}</p>
                                        <p className="text-xs text-muted-foreground">
                                             {vehicle.model}
                                             {vehicle.year ? ` · ${vehicle.year}` : ""}
                                        </p>
                                   </TableCell>
                                   <TableCell>{vehicle.capacity ? `${vehicle.capacity} kursi` : "-"}</TableCell>
                                   <TableCell>
                                        <VehicleStatusBadge status={vehicle.status} />
                                   </TableCell>
                                   <TableCell>
                                        {filled.length === 0 ? (
                                             "-"
                                        ) : (
                                             <div className="space-y-0.5 text-xs">
                                                  {filled.map(([label, date]) => (
                                                       <p key={label}>
                                                            <span className="text-muted-foreground">{label}:</span> {formatTanggal(date as Date)}
                                                       </p>
                                                  ))}
                                             </div>
                                        )}
                                   </TableCell>
                                   <TableCell>
                                        <div className="flex justify-end gap-1">
                                             <VehicleFormDialog vehicle={toFormData(vehicle)}>
                                                  <Button variant="ghost" size="sm">
                                                       <Pencil className="h-4 w-4" />
                                                       Ubah
                                                  </Button>
                                             </VehicleFormDialog>
                                             <ToggleActiveButton
                                                  id={vehicle.id}
                                                  name={vehicle.plate}
                                                  isActive={vehicle.status !== "NONAKTIF"}
                                                  action={setVehicleActive}
                                             />
                                        </div>
                                   </TableCell>
                              </TableRow>
                         );
                    })}
               </TableBody>
          </Table>
     );
}