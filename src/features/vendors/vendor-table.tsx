import { Pencil } from "lucide-react";
import type { Vendor } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/data/status-badge";
import { ToggleActiveButton } from "@/components/data/toggle-active-button";
import { vendorTypeLabels } from "@/lib/validations/vendor";
import { setVendorActive } from "./actions";
import { VendorFormDialog } from "./vendor-form";

export function VendorTable({ items, hasFilter }: { items: Vendor[]; hasFilter: boolean }) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    {hasFilter ? "Tidak ada vendor yang cocok." : "Belum ada vendor. Klik Tambah Vendor untuk mulai."}
               </p>
          );
     }

     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Vendor</TableHead>
                         <TableHead>Tipe</TableHead>
                         <TableHead>Telepon</TableHead>
                         <TableHead>Alamat</TableHead>
                         <TableHead>Status</TableHead>
                         <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((vendor) => (
                         <TableRow key={vendor.id}>
                              <TableCell>
                                   <p className="font-medium">{vendor.name}</p>
                              </TableCell>
                              <TableCell>
                                   <span className="inline-flex rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-medium text-sky-700">
                                        {vendorTypeLabels[vendor.type]}
                                   </span>
                              </TableCell>
                              <TableCell>{vendor.phone ?? "-"}</TableCell>
                              <TableCell className="max-w-xs">
                                   <p className="line-clamp-2">{vendor.address ?? "-"}</p>
                              </TableCell>
                              <TableCell>
                                   <StatusBadge active={vendor.isActive} />
                              </TableCell>
                              <TableCell>
                                   <div className="flex justify-end gap-1">
                                        <VendorFormDialog vendor={vendor}>
                                             <Button variant="ghost" size="sm">
                                                  <Pencil className="h-4 w-4" />
                                                  Ubah
                                             </Button>
                                        </VendorFormDialog>
                                        <ToggleActiveButton
                                             id={vendor.id}
                                             name={vendor.name}
                                             isActive={vendor.isActive}
                                             action={setVendorActive}
                                        />
                                   </div>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}