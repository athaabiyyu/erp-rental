import ExcelJS from "exceljs";
import * as React from "react";
import { Document, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatRupiah, formatTanggal } from "../../lib/format";
import type { ReportCell, ReportColumnFormat, ReportDataset } from "./queries";

function cellValue(value: ReportCell): string {
  return value === null ? "" : typeof value === "bigint" ? value.toString() : String(value);
}

function safeCsvValue(value: ReportCell): string {
  const text = cellValue(value);
  const guarded = typeof value === "string" && /^\s*[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${guarded.replace(/"/g, '""')}"`;
}

export function buildReportCsv(report: ReportDataset): string {
  const rows = [
    [report.title],
    [report.subtitle],
    [],
    report.columns.map((column) => column.label),
    ...report.rows,
  ];
  return `\uFEFF${rows.map((row) => row.map(safeCsvValue).join(",")).join("\r\n")}`;
}

function excelValue(value: ReportCell): string | number | null {
  if (typeof value !== "bigint") return value;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : value.toString();
}

export async function buildReportWorkbook(report: ReportDataset, companyName: string) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "ERP Rental";
  const worksheet = workbook.addWorksheet("Laporan", {
    views: [{ state: "frozen", ySplit: 4 }],
    pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  const columnCount = report.columns.length;
  worksheet.mergeCells(1, 1, 1, columnCount);
  worksheet.getCell(1, 1).value = companyName;
  worksheet.mergeCells(2, 1, 2, columnCount);
  worksheet.getCell(2, 1).value = report.title;
  worksheet.mergeCells(3, 1, 3, columnCount);
  worksheet.getCell(3, 1).value = report.subtitle;
  worksheet.addRow(report.columns.map((column) => column.label));

  const header = worksheet.getRow(4);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF334155" } };
  header.alignment = { vertical: "middle" };

  for (const row of report.rows) {
    worksheet.addRow(row.map(excelValue));
  }
  worksheet.columns = report.columns.map((column) => ({
    width: Math.max(14, Math.min(34, column.label.length + 4)),
  }));
  worksheet.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: columnCount } };
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber > 4) row.alignment = { vertical: "top" };
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const output = new Uint8Array(buffer.byteLength);
  output.set(new Uint8Array(buffer));
  return output;
}

function formattedCell(value: ReportCell, format: ReportColumnFormat): string {
  if (value === null) return "—";
  if (format === "money" && typeof value === "bigint") return formatRupiah(value);
  if (format === "date" && typeof value === "string") return formatTanggal(value);
  return String(value);
}

const styles = StyleSheet.create({
  page: { padding: 28, fontSize: 8, fontFamily: "Helvetica", color: "#111827" },
  company: { fontSize: 10, fontWeight: 700, marginBottom: 8 },
  title: { fontSize: 16, fontWeight: 700, marginBottom: 5 },
  subtitle: { fontSize: 8, color: "#475569", marginBottom: 14 },
  table: { width: "100%" },
  row: { flexDirection: "row", width: "100%" },
  headerCell: {
    flexGrow: 1,
    flexBasis: 0,
    padding: 5,
    backgroundColor: "#334155",
    color: "#FFFFFF",
    fontSize: 7,
    fontWeight: 700,
  },
  cell: {
    flexGrow: 1,
    flexBasis: 0,
    padding: 5,
    borderBottomWidth: 0.5,
    borderBottomColor: "#CBD5E1",
    fontSize: 7,
  },
});

export async function buildReportPdf(report: ReportDataset, companyName: string) {
  const document = (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page} wrap>
        <Text style={styles.company}>{companyName}</Text>
        <Text style={styles.title}>{report.title}</Text>
        <Text style={styles.subtitle}>{report.subtitle}</Text>
        <View style={styles.table}>
          <View style={styles.row} fixed>
            {report.columns.map((column) => (
              <Text key={column.label} style={styles.headerCell}>{column.label}</Text>
            ))}
          </View>
          {report.rows.map((row, rowIndex) => (
            <View key={rowIndex} style={styles.row} wrap={false}>
              {row.map((value, cellIndex) => {
                const format = report.columns[cellIndex]?.format ?? "text";
                return (
                  <Text key={cellIndex} style={styles.cell}>
                    {formattedCell(value, format)}
                  </Text>
                );
              })}
            </View>
          ))}
        </View>
      </Page>
    </Document>
  );
  const buffer = await renderToBuffer(document);
  const output = new Uint8Array(buffer.byteLength);
  output.set(buffer);
  return output;
}
