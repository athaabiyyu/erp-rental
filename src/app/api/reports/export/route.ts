import { NextResponse } from "next/server";
import { getCompanySetting } from "@/features/company-settings/queries";
import { getReportDataset, isReportType } from "@/features/reports/queries";
import { parseReportPeriod } from "@/features/reports/params";
import { buildReportCsv, buildReportPdf, buildReportWorkbook } from "@/features/reports/report-export";
import { requireUser } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FORMATS = ["csv", "xlsx", "pdf"] as const;
type ExportFormat = (typeof FORMATS)[number];

export async function GET(request: Request) {
  await requireUser();
  const { searchParams } = new URL(request.url);
  const reportValue = searchParams.get("report");
  const formatValue = searchParams.get("format");

  if (!reportValue || !isReportType(reportValue)) {
    return NextResponse.json({ error: "Jenis laporan tidak valid." }, { status: 400 });
  }
  if (!formatValue || !FORMATS.includes(formatValue as ExportFormat)) {
    return NextResponse.json({ error: "Format ekspor tidak valid." }, { status: 400 });
  }

  const parsedPeriod = parseReportPeriod({
    from: searchParams.get("from") ?? undefined,
    to: searchParams.get("to") ?? undefined,
  });
  if (parsedPeriod.error || !parsedPeriod.period) {
    return NextResponse.json({ error: parsedPeriod.error ?? "Rentang tanggal tidak valid." }, { status: 400 });
  }

  try {
    const [report, company] = await Promise.all([
      getReportDataset(reportValue, parsedPeriod.period),
      getCompanySetting(),
    ]);
    const filename = `laporan-${report.type}-${parsedPeriod.period.from}-${parsedPeriod.period.to}`;

    if (formatValue === "csv") {
      return new Response(buildReportCsv(report), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}.csv"`,
          "Cache-Control": "no-store",
        },
      });
    }

    if (formatValue === "xlsx") {
      const bytes = await buildReportWorkbook(report, company.name);
      return new Response(bytes, {
        headers: {
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": `attachment; filename="${filename}.xlsx"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const bytes = await buildReportPdf(report, company.name);
    return new Response(bytes, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}.pdf"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Ekspor laporan gagal:", error);
    return NextResponse.json({ error: "Gagal membuat laporan." }, { status: 500 });
  }
}
