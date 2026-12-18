import Link from "next/link";
import { AlertCircle, CalendarClock, FileText } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getDashboardData } from "@/features/reports/queries";
import { parseReportPeriod } from "@/features/reports/params";
import { RevenueExpenseChart } from "@/features/reports/revenue-expense-chart";
import { describeDays, DOC_LABEL } from "@/lib/reminder-calc";
import { todayJakartaInput } from "@/lib/date-input";
import { formatRupiah } from "@/lib/format";
import { navItems } from "@/lib/navigation";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function MetricCard({ label, value, detail }: { label: string; value: bigint; detail?: string }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-xl font-semibold tabular-nums">{formatRupiah(value)}</p>
      {detail ? <p className="mt-1 text-xs text-muted-foreground">{detail}</p> : null}
    </Card>
  );
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const user = await requireUser();
  const search = await searchParams;
  const today = todayJakartaInput();
  const parsedPeriod = parseReportPeriod(search, today);
  const chartPeriod = parsedPeriod.period ?? { from: `${today.slice(0, 7)}-01`, to: today };
  const dashboard = await getDashboardData(chartPeriod);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Halo, {user.name ?? user.username}. Ringkasan operasional dan keuangan.
          </p>
        </div>
        <Link href="/reports" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
          <FileText className="h-4 w-4" />Lihat laporan
        </Link>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <MetricCard label="Omzet hari ini" value={dashboard.metrics.dayRevenue} />
        <MetricCard label="Omzet minggu ini" value={dashboard.metrics.weekRevenue} />
        <MetricCard label="Omzet bulan ini" value={dashboard.metrics.monthRevenue} />
        <MetricCard
          label="Total pengeluaran bulan ini"
          value={dashboard.metrics.monthTotalExpenses}
          detail="HPP + pengeluaran operasional"
        />
        <MetricCard label="Laba kotor bulan ini" value={dashboard.metrics.grossProfitThisMonth} />
        <MetricCard label="Laba bersih bulan ini" value={dashboard.metrics.netProfitThisMonth} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Piutang pelanggan"
          value={dashboard.finance.receivable.outstanding}
          detail={`${dashboard.finance.receivable.unpaidCount} invoice belum lunas`}
        />
        <MetricCard label="Utang ke vendor" value={dashboard.finance.totalVendorDebt} />
        <MetricCard
          label="Saldo kas & bank"
          value={dashboard.finance.totalBalance}
          detail={`${dashboard.finance.accounts.length} rekening tampil`}
        />
        <Card className="p-4">
          <p className="text-sm text-muted-foreground">Booking aktif</p>
          <p className="mt-2 text-xl font-semibold tabular-nums">{dashboard.activeBookings}</p>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Omzet vs Pengeluaran</CardTitle>
            <CardDescription>HPP dan pengeluaran operasional dalam jutaan Rupiah.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form action="/" method="get" className="flex flex-wrap items-end gap-3">
              <label className="grid gap-1 text-sm">
                Dari
                <input
                  className="h-9 rounded-md border bg-background px-2"
                  type="date"
                  name="from"
                  defaultValue={first(search.from) ?? chartPeriod.from}
                />
              </label>
              <label className="grid gap-1 text-sm">
                Sampai
                <input
                  className="h-9 rounded-md border bg-background px-2"
                  type="date"
                  name="to"
                  defaultValue={first(search.to) ?? chartPeriod.to}
                />
              </label>
              <button className={cn(buttonVariants({ size: "sm" }))} type="submit">
                Terapkan
              </button>
            </form>
            {parsedPeriod.error ? (
              <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
                <AlertCircle className="h-4 w-4" />{parsedPeriod.error}
              </p>
            ) : dashboard.chart.length > 0 ? (
              <RevenueExpenseChart data={dashboard.chart} />
            ) : (
              <p className="py-16 text-center text-sm text-muted-foreground">Belum ada transaksi pada periode ini.</p>
            )}
            {dashboard.finance.accounts.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[420px] text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2 font-medium">Rekening</th>
                      <th className="py-2 font-medium">Jenis</th>
                      <th className="py-2 text-right font-medium">Saldo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.finance.accounts.map((account) => (
                      <tr key={account.id} className="border-b last:border-0">
                        <td className="py-2">{account.name}</td>
                        <td className="py-2">{account.type === "KAS" ? "Kas" : "Bank"}</td>
                        <td className="py-2 text-right tabular-nums">{formatRupiah(account.balance)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Invoice jatuh tempo</CardTitle>
            <CardDescription>Invoice belum lunas yang jatuh tempo hari ini atau sebelumnya.</CardDescription>
          </CardHeader>
          <CardContent>
            {dashboard.dueInvoices.length > 0 ? (
              <ul className="space-y-3">
                {dashboard.dueInvoices.map((invoice) => (
                  <li key={invoice.id} className="border-b pb-3 last:border-0 last:pb-0">
                    <Link href="/finance/receivables" className="font-medium hover:underline">{invoice.code}</Link>
                    <p className="text-xs text-muted-foreground">
                      {invoice.customerName} · jatuh tempo {invoice.dueDate}
                    </p>
                    <p className="mt-1 text-sm font-semibold tabular-nums">{formatRupiah(invoice.outstanding)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Tidak ada invoice jatuh tempo.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CalendarClock className="h-5 w-5" />Pengingat armada
          </CardTitle>
          <CardDescription>Pajak, STNK, KIR, dan asuransi yang lewat atau jatuh tempo dalam 30 hari.</CardDescription>
        </CardHeader>
        <CardContent>
          {dashboard.reminders.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {dashboard.reminders.map((reminder) => (
                <Link
                  key={`${reminder.vehicleId}-${reminder.kind}-${reminder.dueDate}`}
                  href="/fleet"
                  className="rounded-lg border p-3 transition-colors hover:bg-accent"
                >
                  <p className="font-medium">{reminder.plate} · {DOC_LABEL[reminder.kind]}</p>
                  <p className="text-sm text-muted-foreground">{reminder.model} · {reminder.dueDate}</p>
                  <p className={cn("mt-1 text-sm font-medium", reminder.level === "LEWAT" && "text-destructive")}>
                    {describeDays(reminder.daysLeft)}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Tidak ada dokumen armada yang perlu ditindaklanjuti.</p>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {navItems
          .filter((item) => ["/bookings", "/invoices", "/fleet", "/finance"].includes(item.href))
          .map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-3 rounded-xl border bg-card p-4 text-sm font-medium transition-colors hover:bg-accent"
              >
                <Icon className="h-5 w-5" />{item.label}
              </Link>
            );
          })}
      </div>
    </div>
  );
}
