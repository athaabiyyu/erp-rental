import { Suspense } from "react";
import { Card } from "@/components/ui/card";
import { SearchBox } from "@/components/data/search-box";
import { AgingSummaryCards, AgingTable } from "@/features/finance/aging-table";
import { FinanceListPagination } from "@/features/finance/finance-nav";
import { listPayables } from "@/features/finance/aging-queries";
import { parseFinanceListParams } from "@/features/finance/params";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Utang Vendor | ERP Rental, Travel & Tour" };

export default async function PayablesPage({
     searchParams,
}: {
     searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
     await requireUser();
     const params = parseFinanceListParams(await searchParams);
     const data = await listPayables(params);

     return (
          <div className="space-y-4">
               <div>
                    <h1 className="text-2xl font-semibold">Utang Vendor</h1>
                    <p className="text-sm text-muted-foreground">
                         Biaya booking yang belum dibayar. Umur tagihan dihitung dari tanggal jatuh tempo.
                    </p>
               </div>
               <AgingSummaryCards summary={data.summary} totalAmount={data.totalAmount} />
               <Suspense fallback={null}>
                    <SearchBox placeholder="Cari vendor, booking, pelanggan, atau biaya..." />
               </Suspense>
               <Card className="overflow-hidden">
                    <AgingTable items={data.items} hasFilter={params.q !== ""} type="UTANG" />
                    <FinanceListPagination
                         basePath="/finance/payables"
                         q={params.q}
                         page={data.page}
                         totalPages={data.totalPages}
                         total={data.total}
                    />
               </Card>
          </div>
     );
}
