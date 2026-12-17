import { Card } from "@/components/ui/card";
import { AccountSummaryTable, VendorDebtTable } from "@/features/finance/account-summary-table";
import { getFinanceOverview } from "@/features/finance/queries";
import { formatRupiah } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Keuangan | ERP Rental, Travel & Tour" };

export default async function FinancePage() {
  await requireUser();
  const summary = await getFinanceOverview();
  const negativeBalance = summary.totalBalance < BigInt(0);

  return (
       <div className="space-y-4">
            <div>
                 <h1 className="text-2xl font-semibold">Keuangan</h1>
                 <p className="text-sm text-muted-foreground">
                      Saldo dihitung dari saldo awal, pembayaran invoice aktif, dan biaya lunas yang terhubung ke rekening.
                 </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
                 <Card className="p-4">
                      <p className="text-xs text-muted-foreground">Total saldo rekening</p>
                      <p className={cn("mt-1 text-lg font-semibold tabular-nums", negativeBalance && "text-red-600")}>
                           {formatRupiah(summary.totalBalance)}
                      </p>
                 </Card>
                 <Card className="p-4">
                      <p className="text-xs text-muted-foreground">Total piutang pelanggan</p>
                      <p className="mt-1 text-lg font-semibold tabular-nums">{formatRupiah(summary.receivable.outstanding)}</p>
                 </Card>
                 <Card className="p-4">
                      <p className="text-xs text-muted-foreground">Total utang vendor</p>
                      <p className="mt-1 text-lg font-semibold tabular-nums">{formatRupiah(summary.totalVendorDebt)}</p>
                 </Card>
            </div>

            <section className="space-y-2">
                 <div>
                      <h2 className="text-lg font-semibold">Saldo rekening</h2>
                      <p className="text-sm text-muted-foreground">Pilih rekening untuk melihat buku kas dan saldo berjalan.</p>
                 </div>
                 <Card className="overflow-hidden">
                      <AccountSummaryTable accounts={summary.accounts} />
                 </Card>
            </section>

            <section className="space-y-2">
                 <div>
                      <h2 className="text-lg font-semibold">Utang per vendor</h2>
                      <p className="text-sm text-muted-foreground">Biaya aktif berstatus Utang, termasuk vendor yang sudah nonaktif.</p>
                 </div>
                 <Card className="overflow-hidden">
                      <VendorDebtTable debts={summary.vendorDebts} />
                 </Card>
            </section>
       </div>
  );
}
