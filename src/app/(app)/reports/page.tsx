import Link from "next/link";
import { AlertCircle, Download } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { getCompanySetting } from "@/features/company-settings/queries";
import { parseReportPeriod } from "@/features/reports/params";
import {
  getReportDataset,
  isReportType,
  REPORT_TYPES,
  type ReportCell,
  type ReportColumnFormat,
  type ReportType,
} from "@/features/reports/queries";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { todayJakartaInput } from "@/lib/date-input";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";

type SearchParams = Record<string, string | string[] | undefined>;

const REPORT_LABELS: Record<ReportType, string> = {
  "profit-loss": "Laba rugi",
  "booking-costing": "HPP & margin per booking",
  "service-revenue": "Pendapatan per jenis layanan",
  "expense-category": "Pengeluaran per kategori",
  "vehicle-performance": "Performa kendaraan",
  "cashflow-account": "Arus kas per rekening",
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function parseType(value: string | undefined): { type: ReportType; error: string | null } {
  if (!value) return { type: "profit-loss", error: null };
  if (isReportType(value)) return { type: value, error: null };
  return { type: "profit-loss", error: "Jenis laporan tidak valid." };
}

function cellText(value: ReportCell, format: ReportColumnFormat): string {
  if (value === null) return "—";
  if (format === "money" && typeof value === "bigint") return formatRupiah(value);
  if (format === "date" && typeof value === "string") return formatTanggal(value);
  return String(value);
}

function exportUrl(type: ReportType, format: "csv" | "xlsx" | "pdf", from: string, to: string) {
  const query = new URLSearchParams({ report: type, format, from, to });
  return `/api/reports/export?${query.toString()}`;
}

export default async function ReportsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireUser();
  const search = await searchParams;
  const parsedPeriod = parseReportPeriod(search, todayJakartaInput());
  const parsedType = parseType(first(search.type));
  const error = parsedPeriod.error ?? parsedType.error;
  const period = parsedPeriod.period;
  const [company, report] = await Promise.all([
    getCompanySetting(),
    period && !parsedType.error ? getReportDataset(parsedType.type, period) : Promise.resolve(null),
  ]);
  const from = period?.from ?? first(search.from) ?? "";
  const to = period?.to ?? first(search.to) ?? "";

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Laporan</h1>
        <p className="text-sm text-muted-foreground">{company.name} · Ringkasan keuangan dan operasional.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filter laporan</CardTitle>
          <CardDescription>Pilih laporan dan rentang tanggal. Periode awal dan akhir dihitung inklusif.</CardDescription>
        </CardHeader>
        <CardContent>
          <form action="/reports" method="get" className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-sm">
              Laporan
              <select className="h-9 min-w-56 rounded-md border bg-background px-2" name="type" defaultValue={parsedType.type}>
                {REPORT_TYPES.map((type) => <option key={type} value={type}>{REPORT_LABELS[type]}</option>)}
              </select>
            </label>
            <label className="grid gap-1 text-sm">
              Dari
              <input className="h-9 rounded-md border bg-background px-2" type="date" name="from" defaultValue={from} required />
            </label>
            <label className="grid gap-1 text-sm">
              Sampai
              <input className="h-9 rounded-md border bg-background px-2" type="date" name="to" defaultValue={to} required />
            </label>
            <button type="submit" className={cn(buttonVariants({ size: "sm" }))}>Tampilkan</button>
          </form>
          {error ? (
            <p role="alert" className="mt-4 flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="h-4 w-4" />{error}
            </p>
          ) : null}
        </CardContent>
      </Card>

      {report && period ? (
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <CardTitle>{report.title}</CardTitle>
                <CardDescription className="mt-2">{report.subtitle}</CardDescription>
              </div>
              <div className="flex flex-wrap gap-2">
                {(["csv", "xlsx", "pdf"] as const).map((format) => (
                  <Link
                    key={format}
                    href={exportUrl(report.type, format, period.from, period.to)}
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                  >
                    <Download className="h-4 w-4" />{format.toUpperCase()}
                  </Link>
                ))}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {report.rows.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      {report.columns.map((column) => (
                        <th key={column.label} className="px-3 py-2 font-medium first:pl-0 last:pr-0">{column.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {report.rows.map((row, rowIndex) => (
                      <tr key={rowIndex} className="border-b last:border-0">
                        {row.map((value, cellIndex) => {
                          const format = report.columns[cellIndex]?.format ?? "text";
                          return (
                            <td key={cellIndex} className={cn("px-3 py-2 first:pl-0 last:pr-0", format === "money" && "text-right tabular-nums")}>
                              {cellText(value, format)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-muted-foreground">Tidak ada data pada periode ini.</p>
            )}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
