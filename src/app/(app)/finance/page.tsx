import Link from "next/link";
import { ArrowRight, Plus, Receipt, Repeat2, Scale, UsersRound } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AccountSummaryTable, VendorDebtTable } from "@/features/finance/account-summary-table";
import { ExpenseFormDialog, TransferFormDialog } from "@/features/finance/finance-forms";
import { getPaymentBankOptions } from "@/features/payments/queries";
import { getFinanceOverview } from "@/features/finance/queries";
import { formatRupiah } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata = { title: "Keuangan | ERP Rental, Travel & Tour" };

export default async function FinancePage() {
  await requireUser();
  const [summary, banks] = await Promise.all([getFinanceOverview(), getPaymentBankOptions()]);
  const negativeBalance = summary.totalBalance < BigInt(0);

  return (
       <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                 <div>
                      <h1 className="text-2xl font-semibold">Keuangan</h1>
                      <p className="text-sm text-muted-foreground">
                           Saldo mencakup saldo awal, pembayaran, biaya booking lunas, pengeluaran, dan transfer rekening.
                      </p>
                 </div>
                 <div className="flex flex-wrap gap-2">
                      <ExpenseFormDialog accounts={banks}>
                           <Button><Plus className="h-4 w-4" />Catat Pengeluaran</Button>
                      </ExpenseFormDialog>
                      <TransferFormDialog accounts={banks}>
                           <Button variant="outline" disabled={banks.length < 2}>
                                <Repeat2 className="h-4 w-4" />Transfer Rekening
                           </Button>
                      </TransferFormDialog>
                 </div>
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

            <div className="flex flex-wrap gap-2">
                 <Link href="/finance/payables" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                      <Receipt className="h-4 w-4" />Utang vendor
                 </Link>
                 <Link href="/finance/receivables" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                      <UsersRound className="h-4 w-4" />Piutang pelanggan
                 </Link>
                 <Link href="/finance/reconciliation" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                      <Scale className="h-4 w-4" />Rekonsiliasi
                 </Link>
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
                      <div className="flex flex-wrap items-center justify-between gap-2">
                           <div>
                                <h2 className="text-lg font-semibold">Pengeluaran operasional</h2>
                                <p className="text-sm text-muted-foreground">Pengeluaran di luar booking yang sudah dibayar.</p>
                           </div>
                           <Link href="/finance/expenses" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
                                <Receipt className="h-4 w-4" />Riwayat pengeluaran<ArrowRight className="h-4 w-4" />
                           </Link>
                      </div>
                 </div>
            </section>

            <section className="space-y-2">
                 <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                           <div>
                                <h2 className="text-lg font-semibold">Transfer antar rekening</h2>
                                <p className="text-sm text-muted-foreground">Setiap transfer menampilkan pasangan kas keluar dan kas masuk.</p>
                           </div>
                           <Link href="/finance/transfers" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
                                <Repeat2 className="h-4 w-4" />Riwayat transfer<ArrowRight className="h-4 w-4" />
                           </Link>
                      </div>
                 </div>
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
