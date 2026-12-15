import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { SearchBox } from "@/components/data/search-box";
import { requireUser } from "@/lib/session";
import { formatRupiah } from "@/lib/format";
import { parseInvoiceParams } from "@/features/invoices/params";
import { listInvoices } from "@/features/invoices/queries";
import { InvoiceNav } from "@/features/invoices/invoice-nav";
import { InvoiceTable } from "@/features/invoices/invoice-table";
import { getPaymentBankOptions, getReceivableSummary } from "@/features/payments/queries";

export default async function InvoicesListPage({
     searchParams,
}: {
     searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
     await requireUser();
     const params = parseInvoiceParams(await searchParams);
     const [{ items, total, page, totalPages }, summary, banks] = await Promise.all([
          listInvoices(params),
          getReceivableSummary(),
          getPaymentBankOptions(),
     ]);
     const hasFilter = params.q !== "" || params.status !== "semua" || params.service !== "semua";

     return (
          <div className="space-y-4">
               <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                         <h1 className="text-xl font-semibold">Invoice</h1>
                         <p className="text-sm text-muted-foreground">
                              Dibuat dari quotation berstatus Disetujui (tab Quotation).
                         </p>
                    </div>
                    <Suspense>
                         <SearchBox placeholder="Cari kode, quotation, booking, atau customer..." />
                    </Suspense>
               </div>

               <div className="grid gap-3 sm:grid-cols-3">
                    <Card className="p-4">
                         <p className="text-xs text-muted-foreground">Total piutang</p>
                         <p className="mt-1 text-lg font-semibold tabular-nums">{formatRupiah(summary.outstanding)}</p>
                    </Card>
                    <Card className="p-4">
                         <p className="text-xs text-muted-foreground">Piutang jatuh tempo</p>
                         <p className="mt-1 text-lg font-semibold tabular-nums text-destructive">
                              {formatRupiah(summary.overdue)}
                         </p>
                    </Card>
                    <Card className="p-4">
                         <p className="text-xs text-muted-foreground">Invoice belum lunas</p>
                         <p className="mt-1 text-lg font-semibold tabular-nums">{summary.unpaidCount}</p>
                    </Card>
               </div>

               <InvoiceNav params={params} page={page} totalPages={totalPages} total={total} />

               <Card className="overflow-x-auto">
                    <InvoiceTable items={items} hasFilter={hasFilter} banks={banks} />
               </Card>
          </div>
     );
}