import { Ban, FileSpreadsheet, FileText, History as HistoryIcon, Wallet } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ServiceTypeBadge } from "@/components/data/status-badge";
import { InvoiceStatusBadge } from "@/components/data/invoice-status-badge";
import { PaymentStatusBadge } from "@/components/data/payment-status-badge";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { CreatePaymentDialog } from "@/features/payments/create-payment-dialog";
import { PaymentHistoryDialog } from "@/features/payments/payment-history-dialog";
import type { BankOption } from "@/features/payments/types";
import { VoidInvoiceDialog } from "./void-invoice-dialog";
import { DeleteInvoiceButton } from "./delete-invoice-button";
import type { InvoiceRow } from "./queries";

export function InvoiceTable({
     items,
     hasFilter,
     banks,
}: {
     items: InvoiceRow[];
     hasFilter: boolean;
     banks: BankOption[];
}) {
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
                         <TableHead className="text-right">Terbayar</TableHead>
                         <TableHead className="text-right">Sisa</TableHead>
                         <TableHead>Status</TableHead>
                         <TableHead>Status bayar</TableHead>
                         <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((inv) => {
                         const isIssued = inv.status === "TERBIT";
                         return (
                              <TableRow key={inv.id}>
                                   <TableCell className="font-medium">
                                        {inv.code}
                                        {inv.quotationCode && (
                                             <p className="text-xs text-muted-foreground">{inv.quotationCode}</p>
                                        )}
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
                                        <p className="text-xs text-muted-foreground">
                                             jatuh tempo {formatTanggal(inv.dueDate)}
                                        </p>
                                   </TableCell>
                                   <TableCell className="whitespace-nowrap text-right tabular-nums">
                                        {formatRupiah(inv.total)}
                                        {inv.taxLabel && <p className="text-xs text-muted-foreground">{inv.taxLabel}</p>}
                                   </TableCell>
                                   <TableCell className="whitespace-nowrap text-right tabular-nums">
                                        {isIssued ? formatRupiah(inv.paid) : "-"}
                                   </TableCell>
                                   <TableCell className="whitespace-nowrap text-right tabular-nums">
                                        {isIssued ? formatRupiah(inv.remaining) : "-"}
                                   </TableCell>
                                   <TableCell>
                                        <InvoiceStatusBadge status={inv.status} />
                                        {inv.status === "VOID" && inv.voidReason && (
                                             <p className="mt-1 max-w-[14rem] text-xs text-muted-foreground">
                                                  Alasan: {inv.voidReason}
                                             </p>
                                        )}
                                   </TableCell>
                                   <TableCell>
                                        {inv.payStatus ? (
                                             <PaymentStatusBadge status={inv.payStatus} />
                                        ) : (
                                             <span className="text-muted-foreground">-</span>
                                        )}
                                   </TableCell>
                                   <TableCell>
                                        <div className="flex items-center justify-end gap-1">
                                             {isIssued && inv.remaining > BigInt(0) && (
                                                  <CreatePaymentDialog
                                                       invoiceId={inv.id}
                                                       code={inv.code}
                                                       remaining={inv.remaining.toString()}
                                                       banks={banks}
                                                  >
                                                       <Button variant="ghost" size="sm">
                                                            <Wallet className="h-4 w-4" />
                                                            Bayar
                                                       </Button>
                                                  </CreatePaymentDialog>
                                             )}
                                             {isIssued && (
                                                  <a
                                                       href={`/api/invoices/${inv.id}/pdf`}
                                                       className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                                                  >
                                                       <FileText className="h-4 w-4" />
                                                       PDF
                                                  </a>
                                             )}
                                             {inv.payments.length > 0 && (
                                                  <PaymentHistoryDialog code={inv.code} payments={inv.payments}>
                                                       <Button variant="ghost" size="sm">
                                                            <HistoryIcon className="h-4 w-4" />
                                                            Riwayat ({inv.payments.length})
                                                       </Button>
                                                  </PaymentHistoryDialog>
                                             )}
                                             {isIssued && (
                                                  <a
                                                       href={`/api/invoices/${inv.id}/excel`}
                                                       className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                                                  >
                                                       <FileSpreadsheet className="h-4 w-4" />
                                                       Excel
                                                  </a>
                                             )}
                                             {isIssued && (
                                                  <VoidInvoiceDialog id={inv.id} code={inv.code}>
                                                       <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="text-destructive"
                                                            disabled={inv.activePaymentCount > 0}
                                                            title={
                                                                 inv.activePaymentCount > 0
                                                                      ? "Batalkan pembayarannya dulu"
                                                                      : undefined
                                                            }
                                                       >
                                                            <Ban className="h-4 w-4" />
                                                            Void
                                                       </Button>
                                                  </VoidInvoiceDialog>
                                             )}
                                             <DeleteInvoiceButton
                                                  id={inv.id}
                                                  code={inv.code}
                                                  paymentCount={inv.payments.length}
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