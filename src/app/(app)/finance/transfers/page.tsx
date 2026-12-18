import { Suspense } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchBox } from "@/components/data/search-box";
import { FinanceListPagination } from "@/features/finance/finance-nav";
import { TransferFormDialog } from "@/features/finance/finance-forms";
import { TransferTable } from "@/features/finance/finance-tables";
import { getPaymentBankOptions } from "@/features/payments/queries";
import { listTransfers } from "@/features/finance/queries";
import { parseFinanceListParams } from "@/features/finance/params";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Transfer Rekening | ERP Rental, Travel & Tour" };

export default async function FinanceTransfersPage({
     searchParams,
}: {
     searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
     await requireUser();
     const params = parseFinanceListParams(await searchParams);
     const [{ items, total, page, totalPages }, banks] = await Promise.all([
          listTransfers(params),
          getPaymentBankOptions(),
     ]);

     return (
          <div className="space-y-4">
               <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                         <h1 className="text-2xl font-semibold">Transfer Antar Rekening</h1>
                         <p className="text-sm text-muted-foreground">Transfer membuat dua mutasi yang terhubung dan saldonya berimbang.</p>
                    </div>
                    <TransferFormDialog accounts={banks}>
                         <Button disabled={banks.length < 2}><Plus className="h-4 w-4" />Catat Transfer</Button>
                    </TransferFormDialog>
               </div>
               {banks.length < 2 && (
                    <p className="text-sm text-muted-foreground">Tambahkan minimal dua rekening aktif untuk mencatat transfer.</p>
               )}
               <Suspense fallback={null}>
                    <SearchBox placeholder="Cari catatan atau nama rekening..." />
               </Suspense>
               <Card className="overflow-hidden">
                    <TransferTable items={items} accounts={banks} hasFilter={params.q !== ""} />
                    <FinanceListPagination
                         basePath="/finance/transfers"
                         q={params.q}
                         page={page}
                         totalPages={totalPages}
                         total={total}
                    />
               </Card>
          </div>
     );
}
