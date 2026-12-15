import ExcelJS from "exceljs";
import { buildInvoiceSheet, type InvoiceSheetInput, type SheetStyle } from "@/lib/invoice-sheet";

const COLUMN_WIDTHS = [3.6, 14.4, 40, 4.4, 10.6, 14.3];
const COLUMNS = ["A", "B", "C", "D", "E", "F"];
const ARIAL = "Arial";
const COURIER = "Courier New";

const THIN = { style: "thin" } as const;
const BOX = { top: THIN, left: THIN, bottom: THIN, right: THIN };

type StyleSpec = {
     font: Partial<ExcelJS.Font>;
     alignment?: Partial<ExcelJS.Alignment>;
     numFmt?: string;
     fill?: string;
     box?: boolean;
};

const STYLES: Record<SheetStyle, StyleSpec> = {
     title: { font: { name: COURIER, size: 14, bold: true } },
     metaLeft: { font: { name: COURIER, size: 9, bold: true }, alignment: { horizontal: "left" } },
     metaRight: { font: { name: COURIER, size: 9, bold: true }, alignment: { horizontal: "right" } },
     head: {
          font: { name: COURIER, size: 9, bold: true },
          alignment: { horizontal: "center", vertical: "middle" },
          fill: "FFD9D9D9",
          box: true,
     },
     no: { font: { name: ARIAL, size: 9, bold: true }, alignment: { horizontal: "center" } },
     text: { font: { name: ARIAL, size: 9, bold: true }, alignment: { horizontal: "left" } },
     qty: { font: { name: ARIAL, size: 9, bold: true }, alignment: { horizontal: "center" } },
     money: {
          font: { name: ARIAL, size: 9, bold: true },
          alignment: { horizontal: "right" },
          numFmt: "#,##0",
     },
     note: { font: { name: ARIAL, size: 9 }, alignment: { horizontal: "left" } },
     sumLabel: { font: { name: ARIAL, size: 9, bold: true }, alignment: { horizontal: "right" } },
     sumValue: {
          font: { name: ARIAL, size: 9, bold: true },
          alignment: { horizontal: "right" },
          numFmt: "#,##0",
          box: true,
     },
     discountValue: {
          font: { name: ARIAL, size: 9, bold: true },
          alignment: { horizontal: "right" },
          numFmt: "-#,##0",
          box: true,
     },
     totalLabel: {
          font: { name: ARIAL, size: 9, bold: true },
          alignment: { horizontal: "center" },
          box: true,
     },
     totalValue: {
          font: { name: ARIAL, size: 14, bold: true },
          alignment: { horizontal: "right" },
          numFmt: "#,##0",
          box: true,
     },
     bankHead: { font: { name: COURIER, size: 8, bold: true } },
     bank: { font: { name: COURIER, size: 8 } },
};

function applyStyle(cell: ExcelJS.Cell, spec: StyleSpec): void {
     cell.font = spec.font;
     if (spec.alignment) cell.alignment = spec.alignment;
     if (spec.numFmt) cell.numFmt = spec.numFmt;
     if (spec.fill) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: spec.fill } };
     if (spec.box) cell.border = BOX;
}

function readPngSize(buf: Buffer): { width: number; height: number } | null {
     const signature = [0x89, 0x50, 0x4e, 0x47];
     if (buf.length < 24 || signature.some((byte, i) => buf[i] !== byte)) return null;
     const width = buf.readUInt32BE(16);
     const height = buf.readUInt32BE(20);
     return width > 0 && height > 0 ? { width, height } : null;
}

/** Bangun file .xlsx di memori. logoPng boleh null (kop tampil tanpa logo). */
export async function buildInvoiceWorkbook(
     input: InvoiceSheetInput,
     logoPng: Buffer | null,
) {
     const model = buildInvoiceSheet(input);

     const wb = new ExcelJS.Workbook();
     wb.creator = "ERP Rental";

     const ws = wb.addWorksheet("Invoice", {
          views: [{ showGridLines: false }],
          properties: { defaultRowHeight: 12 },
          pageSetup: {
               paperSize: 9, // A4
               orientation: "portrait",
               fitToPage: true,
               fitToWidth: 1,
               fitToHeight: 0,
               horizontalCentered: true,
               printArea: `A1:F${model.printLastRow}`,
               margins: { left: 0.5, right: 0.5, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 },
          },
     });

     COLUMN_WIDTHS.forEach((width, i) => {
          ws.getColumn(i + 1).width = width;
     });

     for (let r = 1; r <= model.printLastRow; r++) ws.getRow(r).height = 12;
     ws.getRow(1).height = 18;
     ws.getRow(2).height = 58;
     ws.getRow(3).height = 32;
     ws.getRow(6).height = 15;
     ws.getRow(model.totalRow).height = 17;

     // Garis tabel di seluruh area tabel, termasuk baris kosong (seperti kertas formulir).
     for (let r = model.tableFirstRow; r <= model.tableLastRow; r++) {
          for (const col of COLUMNS) {
               const cell = ws.getCell(`${col}${r}`);
               cell.border = BOX;
               cell.font = { name: ARIAL, size: 9, bold: true };
          }
     }

     for (const spec of model.cells) {
          const cell = ws.getCell(spec.ref);
          if (spec.formula !== undefined) {
               cell.value = { formula: spec.formula, result: spec.result };
          } else if (spec.value !== undefined) {
               cell.value = spec.value;
          }
          applyStyle(cell, STYLES[spec.style]);
     }

     // Kop: logo di kiri, data perusahaan dari Pengaturan di kanan.
     ws.mergeCells("C2:F3");
     const kopCell = ws.getCell("C2");
     kopCell.value = {
          richText: [
               { font: { name: ARIAL, size: 11, bold: true }, text: model.kop.name },
               {
                    font: { name: ARIAL, size: 8 },
                    text: model.kop.lines.length > 0 ? `\n${model.kop.lines.join("\n")}` : "",
               },
          ],
     };
     kopCell.alignment = { wrapText: true, vertical: "middle", horizontal: "left" };

     if (logoPng) {
          const size = readPngSize(logoPng);
          if (size) {
               const imageId = wb.addImage({ base64: logoPng.toString("base64"), extension: "png" });
               const scale = Math.min(72 / size.height, 125 / size.width);
               ws.addImage(imageId, {
                    tl: { col: 0.05, row: 1.05 },
                    ext: { width: Math.round(size.width * scale), height: Math.round(size.height * scale) },
               });
          }
     }

     const data = await wb.xlsx.writeBuffer();
     // Salin ke Uint8Array berbasis ArrayBuffer biasa supaya diterima oleh Response (TypeScript 5.7+).
     const out = new Uint8Array(data.byteLength);
     out.set(new Uint8Array(data));
     return out;
}