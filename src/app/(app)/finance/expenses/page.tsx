import { Suspense } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchBox } from "@/components/data/search-box";
import { ExpenseFormDialog } from "@/features/finance/finance-forms";
import { FinanceListPagination } from "@/features/finance/finance-nav";
import { ExpenseTable } from "@/features/finance/finance-tables";
import { listExpenses } from "@/features/finance/queries";
import { parseFinanceListParams } from "@/features/finance/params";
import { getPaymentBankOptions } from "@/features/payments/queries";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Pengeluaran | ERP Rental, Travel & Tour" };

export default async function FinanceExpensesPage({
     searchParams,
}: {
     searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
     await requireUser();
     const params = parseFinanceListParams(await searchParams);
     const [{ items, total, page, totalPages }, banks] = await Promise.all([
          listExpenses(params),
          getPaymentBankOptions(),
     ]);

     return (
          <div className="space-y-4">
               <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                         <h1 className="text-2xl font-semibold">Pengeluaran Operasional</h1>
                         <p className="text-sm text-muted-foreground">Pengeluaran di luar booking yang sudah dibayar.</p>
                    </div>
                    <ExpenseFormDialog accounts={banks}>
                         <Button><Plus className="h-4 w-4" />Catat Pengeluaran</Button>
                    </ExpenseFormDialog>
               </div>
               <Suspense fallback={null}>
                    <SearchBox placeholder="Cari deskripsi, kategori, atau rekening..." />
               </Suspense>
               <Card className="overflow-hidden">
                    <ExpenseTable items={items} accounts={banks} hasFilter={params.q !== ""} />
                    <FinanceListPagination
                         basePath="/finance/expenses"
                         q={params.q}
                         page={page}
                         totalPages={totalPages}
                         total={total}
                    />
               </Card>
          </div>
     );
}
