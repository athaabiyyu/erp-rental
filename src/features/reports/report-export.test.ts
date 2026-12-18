import { describe, expect, it } from "vitest";
import { buildReportCsv, buildReportPdf, buildReportWorkbook } from "./report-export";
import type { ReportDataset } from "./queries";

const report: ReportDataset = {
  type: "profit-loss",
  title: "Laba Rugi",
  subtitle: "Periode 2026-12-01 s.d. 2026-12-18",
  columns: [
    { label: "Komponen", format: "text" },
    { label: "Jumlah", format: "money" },
  ],
  rows: [
    ["Omzet", BigInt(123456)],
    ["=SUM(1,2)", BigInt("9007199254740993")],
  ],
};

describe("report exports", () => {
  it("quotes CSV and guards spreadsheet formulas in text cells", () => {
    const csv = buildReportCsv(report);

    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain('"\'=SUM(1,2)"');
    expect(csv).toContain('"123456"');
  });

  it("creates an Excel workbook without truncating Rupiah values", async () => {
    const bytes = await buildReportWorkbook(report, "Raincarnation Indonesia");
    const ExcelJS = (await import("exceljs")).default;
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(bytes);

    expect(workbook.getWorksheet("Laporan")?.getCell("B5").value).toBe(123456);
    expect(workbook.getWorksheet("Laporan")?.getCell("B6").value).toBe("9007199254740993");
  });

  it("renders a PDF report", async () => {
    const bytes = await buildReportPdf(report, "Raincarnation Indonesia");
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe("%PDF");
  });
});
