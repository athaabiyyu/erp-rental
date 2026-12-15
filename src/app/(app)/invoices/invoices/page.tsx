import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { SearchBox } from "@/components/data/search-box";
import { requireUser } from "@/lib/session";
import { parseInvoiceParams } from "@/features/invoices/params";
import { listInvoices } from "@/features/invoices/queries";
import { InvoiceNav } from "@/features/invoices/invoice-nav";
import { InvoiceTable } from "@/features/invoices/invoice-table";

export default async function InvoicesListPage({
     searchParams,
}: {
     searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
     await requireUser();
     const params = parseInvoiceParams(await searchParams);
     const { items, total, page, totalPages } = await listInvoices(params);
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

               <InvoiceNav params={params} page={page} totalPages={totalPages} total={total} />

               <Card className="overflow-x-auto">
                    <InvoiceTable items={items} hasFilter={hasFilter} />
               </Card>
          </div>
     );
}