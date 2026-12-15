import Link from "next/link";
import { FilePlus, FileText, Pencil } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ServiceTypeBadge } from "@/components/data/status-badge";
import { QuotationStatusBadge } from "@/components/data/quotation-status-badge";
import { addDaysToInput, dateToInputValue, todayJakartaInput } from "@/lib/date-input";
import { CreateInvoiceDialog } from "@/features/invoices/create-invoice-dialog";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { cn } from "@/lib/utils";
import { DeleteQuotationButton } from "./delete-quotation-button";
import { QuotationStatusSelect } from "./quotation-status-select";
import type { QuotationRow } from "./queries";

export function QuotationTable({ items, hasFilter }: { items: QuotationRow[]; hasFilter: boolean }) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    {hasFilter
                         ? "Tidak ada quotation yang cocok."
                         : "Belum ada quotation. Klik Tambah Quotation atau buat dari halaman Booking."}
               </p>
          );
     }

     const today = todayJakartaInput();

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
                    {items.map((q) => {
                         const isOpen = q.status === "DRAF" || q.status === "TERKIRIM";
                         const expired = isOpen && dateToInputValue(q.validUntil) < today;
                         return (
                              <TableRow key={q.id}>
                                   <TableCell className="font-medium">{q.code}</TableCell>
                                   <TableCell>
                                        <p className="text-sm">{q.bookingCode}</p>
                                        <p className="text-xs text-muted-foreground">{q.customerName}</p>
                                   </TableCell>
                                   <TableCell>
                                        <ServiceTypeBadge type={q.serviceType} />
                                   </TableCell>
                                   <TableCell className="whitespace-nowrap text-sm">
                                        {formatTanggal(q.quotationDate)}
                                        <p className="text-xs text-muted-foreground">s/d {formatTanggal(q.validUntil)}</p>
                                   </TableCell>
                                   <TableCell className="whitespace-nowrap text-right tabular-nums">
                                        {formatRupiah(q.total)}
                                   </TableCell>
                                   <TableCell>
                                        <QuotationStatusBadge status={q.status} />
                                        {expired && <p className="mt-1 text-xs text-amber-700">Lewat masa berlaku</p>}
                                   </TableCell>
                                   <TableCell>
                                        <div className="flex items-center justify-end gap-1">
                                             <QuotationStatusSelect id={q.id} status={q.status} />
                                             {q.status === "DRAF" && (
                                                  <Link
                                                       href={`/invoices/quotations/${q.id}/edit`}
                                                       className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                                                  >
                                                       <Pencil className="h-4 w-4" />
                                                       Ubah
                                                  </Link>
                                             )}
                                             {q.status === "DISETUJUI" && !q.hasActiveInvoice && (
                                                  <CreateInvoiceDialog
                                                       quotationId={q.id}
                                                       quotationCode={q.code}
                                                       subtotal={q.subtotal.toString()}
                                                       discount={q.discount.toString()}
                                                       defaultInvoiceDate={today}
                                                       defaultDueDate={addDaysToInput(today, 7)}
                                                  >
                                                       <Button variant="ghost" size="sm">
                                                            <FilePlus className="h-4 w-4" />
                                                            Buat Invoice
                                                       </Button>
                                                  </CreateInvoiceDialog>
                                             )}
                                             {q.status === "DISETUJUI" && q.hasActiveInvoice && (
                                                  <span className="px-2 text-xs text-muted-foreground">Sudah ada invoice</span>
                                             )}
                                             <a
                                                  href={`/api/quotations/${q.id}/pdf`}
                                                  className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                                             >
                                                  <FileText className="h-4 w-4" />
                                                  PDF
                                             </a>
                                             <DeleteQuotationButton id={q.id} code={q.code} />
                                        </div>
                                   </TableCell>
                              </TableRow>
                         );
                    })}
               </TableBody>
          </Table>
     );
}