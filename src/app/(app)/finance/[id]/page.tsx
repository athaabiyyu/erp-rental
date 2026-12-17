import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { Card } from "@/components/ui/card";
import { AccountTypeBadge, StatusBadge } from "@/components/data/status-badge";
import { FinanceDateFilter, FinancePagination } from "@/features/finance/finance-nav";
import { LedgerTable } from "@/features/finance/ledger-table";
import { getAccountLedger } from "@/features/finance/queries";
import { parseFinanceLedgerParams } from "@/features/finance/params";
import { formatRupiah } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Buku Kas | ERP Rental, Travel & Tour" };

export default async function FinanceAccountPage({
     params,
     searchParams,
}: {
     params: Promise<{ id: string }>;
     searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
     await requireUser();
     const [{ id }, search] = await Promise.all([params, searchParams]);
     const ledgerParams = parseFinanceLedgerParams(search);
     const data = await getAccountLedger(id, ledgerParams);
     if (!data) notFound();

     const negativeBalance = data.accountBalance < BigInt(0);
     const hasDateFilter = ledgerParams.rangeError === null && Boolean(ledgerParams.from || ledgerParams.to);

     return (
          <div className="space-y-4">
               <Link href="/finance" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:underline">
                    <ArrowLeft className="h-4 w-4" />
                    Kembali ke Keuangan
               </Link>

               <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                         <h1 className="text-2xl font-semibold">{data.account.name}</h1>
                         <div className="mt-2 flex items-center gap-2">
                              <AccountTypeBadge type={data.account.type} />
                              <StatusBadge active={data.account.isActive} />
                         </div>
                    </div>
               </div>

               <div className="grid gap-3 sm:grid-cols-2">
                    <Card className="p-4">
                         <p className="text-xs text-muted-foreground">Saldo saat ini</p>
                         <p className={cn("mt-1 text-lg font-semibold tabular-nums", negativeBalance && "text-red-600")}>
                              {formatRupiah(data.accountBalance)}
                         </p>
                    </Card>
                    <Card className="p-4">
                         <p className="text-xs text-muted-foreground">
                              {ledgerParams.from ? `Saldo awal sebelum ${ledgerParams.from}` : "Saldo awal rekening"}
                         </p>
                         <p className="mt-1 text-lg font-semibold tabular-nums">{formatRupiah(data.periodOpeningBalance)}</p>
                    </Card>
               </div>

               <FinanceDateFilter
                    accountId={id}
                    from={ledgerParams.from}
                    to={ledgerParams.to}
                    rangeError={ledgerParams.rangeError}
               />

               <Card className="overflow-hidden">
                    <LedgerTable rows={data.rows} hasDateFilter={hasDateFilter} />
                    <FinancePagination
                         accountId={id}
                         from={ledgerParams.from}
                         to={ledgerParams.to}
                         page={data.page}
                         totalPages={data.totalPages}
                         total={data.total}
                    />
               </Card>
          </div>
     );
}
