import { Ban, FileSpreadsheet } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ServiceTypeBadge } from "@/components/data/status-badge";
import { InvoiceStatusBadge } from "@/components/data/invoice-status-badge";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { VoidInvoiceDialog } from "./void-invoice-dialog";
import type { InvoiceRow } from "./queries";

export function InvoiceTable({ items, hasFilter }: { items: InvoiceRow[]; hasFilter: boolean }) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    {hasFilter
                         ? "Tidak ada invoice yang cocok."
                         : "Belum ada invoice. Buat dari quotation berstatus Disetujui di tab Quotation."}
               </p>
          );
     }

     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Kode</TableHead>
                         <TableHead>Booking</TableHead>
                         <TableHead>Layanan</TableHead>
                         <TableHead>Tanggal</TableHead>
                         <TableHead className="text-right">Total</TableHead>
                         <TableHead>Status</TableHead>
                         <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((inv) => (
                         <TableRow key={inv.id}>
                              <TableCell className="font-medium">
                                   {inv.code}
                                   {inv.quotationCode && <p className="text-xs text-muted-foreground">{inv.quotationCode}</p>}
                              </TableCell>
                              <TableCell>
                                   <p className="text-sm">{inv.bookingCode}</p>
                                   <p className="text-xs text-muted-foreground">{inv.customerName}</p>
                              </TableCell>
                              <TableCell>
                                   <ServiceTypeBadge type={inv.serviceType} />
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-sm">
                                   {formatTanggal(inv.invoiceDate)}
                                   <p className="text-xs text-muted-foreground">jatuh tempo {formatTanggal(inv.dueDate)}</p>
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-right tabular-nums">
                                   {formatRupiah(inv.total)}
                                   {inv.taxLabel && <p className="text-xs text-muted-foreground">{inv.taxLabel}</p>}
                              </TableCell>
                              <TableCell>
                                   <InvoiceStatusBadge status={inv.status} />
                                   {inv.status === "VOID" && inv.voidReason && (
                                        <p className="mt-1 max-w-[14rem] text-xs text-muted-foreground">Alasan: {inv.voidReason}</p>
                                   )}
                              </TableCell>
                              <TableCell>
                                   <div className="flex items-center justify-end gap-1">
                                        {inv.status === "TERBIT" && (
                                             <a
                                                  href={`/api/invoices/${inv.id}/excel`}
                                                  className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                                             >
                                                  <FileSpreadsheet className="h-4 w-4" />
                                                  Excel
                                             </a>
                                        )}
                                        {inv.status === "TERBIT" && (
                                             <VoidInvoiceDialog id={inv.id} code={inv.code}>
                                                  <Button variant="ghost" size="sm" className="text-destructive">
                                                       <Ban className="h-4 w-4" />
                                                       Void
                                                  </Button>
                                             </VoidInvoiceDialog>
                                        )}
                                   </div>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}