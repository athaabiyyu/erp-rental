import { CheckCircle2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CostStatusBadge } from "@/components/data/cost-status-badge";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { COST_CATEGORY_LABEL } from "@/lib/validations/cost";
import type { BankOption } from "@/features/payments/types";
import { CostFormDialog } from "./cost-form-dialog";
import { DeleteCostButton } from "./delete-cost-button";
import { MarkPaidDialog } from "./mark-paid-dialog";
import type { CostRow, VendorOption } from "./queries";

export function CostTable({
     items,
     bookingId,
     vendors,
     banks,
}: {
     items: CostRow[];
     bookingId: string;
     vendors: VendorOption[];
     banks: BankOption[];
}) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    Belum ada biaya. Klik Tambah Biaya untuk mulai mencatat.
               </p>
          );
     }

     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Tanggal</TableHead>
                         <TableHead>Kategori</TableHead>
                         <TableHead>Deskripsi</TableHead>
                         <TableHead>Vendor</TableHead>
                         <TableHead className="text-right">Jumlah</TableHead>
                         <TableHead>Status</TableHead>
                         <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((c) => (
                         <TableRow key={c.id}>
                              <TableCell className="whitespace-nowrap text-sm">{formatTanggal(c.costDate)}</TableCell>
                              <TableCell className="text-sm">{COST_CATEGORY_LABEL[c.category]}</TableCell>
                              <TableCell>
                                   <p className="max-w-[18rem] text-sm">{c.description}</p>
                                   {c.notes && <p className="max-w-[18rem] text-xs text-muted-foreground">{c.notes}</p>}
                                   {c.status === "UTANG" && (
                                        <p className="text-xs text-muted-foreground">
                                             Jatuh tempo: {c.dueDate ? formatTanggal(c.dueDate) : "belum dicatat"}
                                        </p>
                                   )}
                              </TableCell>
                              <TableCell className="text-sm">{c.vendorName || "-"}</TableCell>
                              <TableCell className="whitespace-nowrap text-right font-medium">{formatRupiah(BigInt(c.amount))}</TableCell>
                              <TableCell>
                                   <CostStatusBadge status={c.status} />
                                   {c.status === "LUNAS" && c.paidDate && (
                                        <p className="mt-0.5 text-xs text-muted-foreground">{formatTanggal(c.paidDate)}</p>
                                   )}
                              </TableCell>
                              <TableCell>
                                   <div className="flex justify-end gap-1">
                                        {c.status === "UTANG" && (
                                             <MarkPaidDialog id={c.id} description={`${c.description} - ${formatRupiah(BigInt(c.amount))}`} banks={banks}>
                                                  <Button variant="ghost" size="sm">
                                                       <CheckCircle2 className="h-4 w-4" />
                                                       Lunas
                                                  </Button>
                                             </MarkPaidDialog>
                                        )}
                                        <CostFormDialog bookingId={bookingId} cost={c} vendors={vendors} banks={banks}>
                                             <Button variant="ghost" size="sm">
                                                  <Pencil className="h-4 w-4" />
                                                  Ubah
                                             </Button>
                                        </CostFormDialog>
                                        <DeleteCostButton id={c.id} description={c.description} />
                                   </div>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}