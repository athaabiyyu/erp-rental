import { Pencil } from "lucide-react";
import type { Customer } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/data/status-badge";
import { ToggleActiveButton } from "@/components/data/toggle-active-button";
import { setCustomerActive } from "./actions";
import { CustomerFormDialog } from "./customer-form";

export function CustomerTable({ items, hasFilter }: { items: Customer[]; hasFilter: boolean }) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    {hasFilter
                         ? "Tidak ada customer yang cocok."
                         : "Belum ada customer. Klik Tambah Customer untuk mulai."}
               </p>
          );
     }

     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Customer</TableHead>
                         <TableHead>Kontak</TableHead>
                         <TableHead>Alamat</TableHead>
                         <TableHead>Status</TableHead>
                         <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((customer) => (
                         <TableRow key={customer.id}>
                              <TableCell>
                                   <p className="font-medium">{customer.name}</p>
                                   {customer.contactPerson && (
                                        <p className="text-xs text-muted-foreground">Attn: {customer.contactPerson}</p>
                                   )}
                              </TableCell>
                              <TableCell>
                                   <p>{customer.phone ?? "-"}</p>
                                   {customer.email && <p className="text-xs text-muted-foreground">{customer.email}</p>}
                              </TableCell>
                              <TableCell className="max-w-xs">
                                   <p className="line-clamp-2">{customer.address ?? "-"}</p>
                              </TableCell>
                              <TableCell>
                                   <StatusBadge active={customer.isActive} />
                              </TableCell>
                              <TableCell>
                                   <div className="flex justify-end gap-1">
                                        <CustomerFormDialog customer={customer}>
                                             <Button variant="ghost" size="sm">
                                                  <Pencil className="h-4 w-4" />
                                                  Ubah
                                             </Button>
                                        </CustomerFormDialog>
                                        <ToggleActiveButton
                                             id={customer.id}
                                             name={customer.name}
                                             isActive={customer.isActive}
                                             action={setCustomerActive}
                                        />
                                   </div>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}