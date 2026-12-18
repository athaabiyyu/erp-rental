import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { SearchBox } from "@/components/data/search-box";
import { AgingSummaryCards, AgingTable } from "@/features/finance/aging-table";
import { FinanceListPagination } from "@/features/finance/finance-nav";
import { listReceivables } from "@/features/finance/aging-queries";
import { parseFinanceListParams } from "@/features/finance/params";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Piutang Pelanggan | ERP Rental, Travel & Tour" };

export default async function ReceivablesPage({
     searchParams,
}: {
     searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
     await requireUser();
     const params = parseFinanceListParams(await searchParams);
     const data = await listReceivables(params);

     return (
          <div className="space-y-4">
               <div>
                    <h1 className="text-2xl font-semibold">Piutang Pelanggan</h1>
                    <p className="text-sm text-muted-foreground">
                         Sisa invoice TERBIT setelah pembayaran aktif. Umur tagihan dihitung dari tanggal jatuh tempo invoice.
                    </p>
               </div>
               <AgingSummaryCards summary={data.summary} totalAmount={data.totalAmount} />
               <Suspense fallback={null}>
                    <SearchBox placeholder="Cari invoice, booking, atau pelanggan..." />
               </Suspense>
               <Card className="overflow-hidden">
                    <AgingTable items={data.items} hasFilter={params.q !== ""} type="PIUTANG" />
                    <FinanceListPagination
                         basePath="/finance/receivables"
                         q={params.q}
                         page={data.page}
                         totalPages={data.totalPages}
                         total={data.total}
                    />
               </Card>
          </div>
     );
}
