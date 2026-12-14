import { Pencil } from "lucide-react";
import type { Driver } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/data/status-badge";
import { ToggleActiveButton } from "@/components/data/toggle-active-button";
import { setDriverActive } from "./actions";
import { DriverFormDialog } from "./driver-form";

export function DriverTable({ items, hasFilter }: { items: Driver[]; hasFilter: boolean }) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    {hasFilter ? "Tidak ada driver yang cocok." : "Belum ada driver. Klik Tambah Driver untuk mulai."}
               </p>
          );
     }

     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Driver</TableHead>
                         <TableHead>Telepon</TableHead>
                         <TableHead>Nomor SIM</TableHead>
                         <TableHead>Status</TableHead>
                         <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((driver) => (
                         <TableRow key={driver.id}>
                              <TableCell>
                                   <p className="font-medium">{driver.name}</p>
                                   {driver.notes && <p className="line-clamp-1 text-xs text-muted-foreground">{driver.notes}</p>}
                              </TableCell>
                              <TableCell>{driver.phone ?? "-"}</TableCell>
                              <TableCell>{driver.simNumber ?? "-"}</TableCell>
                              <TableCell>
                                   <StatusBadge active={driver.isActive} />
                              </TableCell>
                              <TableCell>
                                   <div className="flex justify-end gap-1">
                                        <DriverFormDialog driver={driver}>
                                             <Button variant="ghost" size="sm">
                                                  <Pencil className="h-4 w-4" />
                                                  Ubah
                                             </Button>
                                        </DriverFormDialog>
                                        <ToggleActiveButton
                                             id={driver.id}
                                             name={driver.name}
                                             isActive={driver.isActive}
                                             action={setDriverActive}
                                        />
                                   </div>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}