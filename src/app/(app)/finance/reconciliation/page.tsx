import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FinanceListPagination } from "@/features/finance/finance-nav";
import { ReconciliationHistoryTable } from "@/features/finance/reconciliation-table";
import { listReconciliations } from "@/features/finance/reconciliation-queries";
import { cn } from "@/lib/utils";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Rekonsiliasi | ERP Rental, Travel & Tour" };

export default async function ReconciliationPage({
     searchParams,
}: {
     searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
     await requireUser();
     const search = await searchParams;
     const page = Math.max(1, Number.parseInt(Array.isArray(search.page) ? search.page[0] ?? "1" : search.page ?? "1", 10) || 1);
     const data = await listReconciliations(page);

     return (
          <div className="space-y-4">
               <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                         <h1 className="text-2xl font-semibold">Rekonsiliasi Rekening</h1>
                         <p className="text-sm text-muted-foreground">
                              Bandingkan saldo sistem dengan rekening koran dan cocokkan mutasi secara manual.
                         </p>
                    </div>
                    <Link href="/finance/reconciliation/new" className={cn(buttonVariants())}>
                         <Plus className="h-4 w-4" />Buat rekonsiliasi
                    </Link>
               </div>
               <Card className="overflow-hidden">
                    <ReconciliationHistoryTable items={data.items} />
                    <FinanceListPagination
                         basePath="/finance/reconciliation"
                         q=""
                         page={data.page}
                         totalPages={data.totalPages}
                         total={data.total}
                    />
               </Card>
          </div>
     );
}
