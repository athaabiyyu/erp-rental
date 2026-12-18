import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { FinanceListPagination } from "@/features/finance/finance-nav";
import { ReconciliationDetailTable } from "@/features/finance/reconciliation-detail-table";
import { getReconciliationDetail } from "@/features/finance/reconciliation-queries";
import { formatRupiah } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Detail Rekonsiliasi | ERP Rental, Travel & Tour" };

export default async function ReconciliationDetailPage({
     params,
     searchParams,
}: {
     params: Promise<{ id: string }>;
     searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
     await requireUser();
     const [{ id }, search] = await Promise.all([params, searchParams]);
     const rawPage = Array.isArray(search.page) ? search.page[0] : search.page;
     const page = Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1);
     const data = await getReconciliationDetail(id, page);
     if (!data) notFound();

     return (
          <div className="space-y-4">
               <Link href="/finance/reconciliation" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
                    <ArrowLeft className="h-4 w-4" />Kembali ke Rekonsiliasi
               </Link>
               <div>
                    <h1 className="text-2xl font-semibold">{data.record.bankAccountName}</h1>
                    <p className="text-sm text-muted-foreground">
                         Periode {data.record.periodStart} sampai {data.record.periodEnd}
                         {data.record.notes ? ` · ${data.record.notes}` : ""}
                    </p>
               </div>
               <div className="grid gap-3 sm:grid-cols-3">
                    <Card className="p-4">
                         <p className="text-xs text-muted-foreground">Saldo rekening koran</p>
                         <p className="mt-1 font-semibold tabular-nums">{formatRupiah(data.record.statementBalance)}</p>
                    </Card>
                    <Card className="p-4">
                         <p className="text-xs text-muted-foreground">Saldo sistem pada akhir periode</p>
                         <p className="mt-1 font-semibold tabular-nums">{formatRupiah(data.record.systemBalance)}</p>
                    </Card>
                    <Card className="p-4">
                         <p className="text-xs text-muted-foreground">Selisih (koran − sistem)</p>
                         <p className={cn("mt-1 font-semibold tabular-nums", data.record.difference !== BigInt(0) && "text-destructive")}>
                              {formatRupiah(data.record.difference)}
                         </p>
                    </Card>
               </div>
               <Card className="space-y-5 overflow-hidden p-4">
                    <ReconciliationDetailTable
                         reconciliationId={id}
                         items={data.items}
                         matched={data.matched}
                    />
                    <FinanceListPagination
                         basePath={`/finance/reconciliation/${id}`}
                         q=""
                         page={data.page}
                         totalPages={data.totalPages}
                         total={data.total}
                    />
               </Card>
          </div>
     );
}
