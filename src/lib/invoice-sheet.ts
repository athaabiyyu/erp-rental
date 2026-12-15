
import { formatPeriode, formatTanggalMurni } from "./format";
import { calcInvoiceTotals, type TaxInput } from "./invoice-calc";
import { itemAmount } from "./quotation-calc";

export type SheetStyle =
     | "title"
     | "metaLeft"
     | "metaRight"
     | "head"
     | "no"
     | "text"
     | "qty"
     | "money"
     | "note"
     | "sumLabel"
     | "sumValue"
     | "discountValue"
     | "totalLabel"
     | "totalValue"
     | "bankHead"
     | "bank";

export type SheetCell = {
     ref: string;
     style: SheetStyle;
     value?: string | number;
     formula?: string;
     result?: number;
};

export type InvoiceSheetInput = {
     code: string;
     invoiceDate: Date;
     customerName: string;
     contactPerson: string | null;
     customerPhone: string | null;
     notes: string | null;
     discount: bigint;
     tax: TaxInput | null;
     downPayment: bigint;
     groups: {
          periodStart: Date | null;
          periodEnd: Date | null;
          serviceName: string;
          route: string | null;
          items: { description: string; qty: number; unitPrice: bigint }[];
     }[];
     company: {
          name: string;
          address: string | null;
          phone: string | null;
          email: string | null;
          instagram: string | null;
          website: string | null;
          invoiceMakerName: string | null;
          invoiceMakerTitle: string | null;
     };
     banks: {
          name: string;
          bankName: string | null;
          accountNumber: string | null;
          accountHolder: string | null;
     }[];
};

export type InvoiceSheetModel = {
     cells: SheetCell[];
     kop: { name: string; lines: string[] };
     tableFirstRow: number;
     tableLastRow: number;
     totalRow: number;
     printLastRow: number;
};

// Ukuran mengikuti contoh: tabel baris 14 sampai 40, Note di baris 31, Down Payment di 39.
const FIRST_TABLE_ROW = 14;
const MIN_ITEM_ROWS = 17;
const MIN_NOTE_LINES = 7;
const NOTE_WIDTH = 52;
const COLUMNS = ["A", "B", "C", "D", "E", "F"];
const HEADERS = ["NO", "PERIOD", "ITEM", "QTY", "PRICE", "AMOUNT"];

/** Excel memakai angka biasa (double). Nominal di aplikasi maksimal 15 digit, jauh di bawah batas ini. */
export function toExcelNumber(n: bigint): number {
     const limit = BigInt(Number.MAX_SAFE_INTEGER);
     if (n > limit || n < -limit) throw new Error("Nominal terlalu besar untuk Excel.");
     return Number(n);
}

/** Pecah teks menjadi baris dengan lebar maksimal tertentu (kata terlalu panjang dipotong). */
export function wrapText(text: string, width: number): string[] {
     const out: string[] = [];
     for (const paragraph of text.split(/\r?\n/)) {
          const words = paragraph
               .trim()
               .split(/\s+/)
               .filter((w) => w !== "");
          let line = "";
          for (let word of words) {
               while (word.length > width) {
                    if (line !== "") {
                         out.push(line);
                         line = "";
                    }
                    out.push(word.slice(0, width));
                    word = word.slice(width);
               }
               if (line === "") line = word;
               else if (line.length + 1 + word.length <= width) line += ` ${word}`;
               else {
                    out.push(line);
                    line = word;
               }
          }
          if (line !== "") out.push(line);
     }
     return out;
}

function formatRate(bp: number): string {
     return (bp / 100).toString().replace(".", ",");
}

export function buildKop(company: InvoiceSheetInput["company"]) {
     const clean = (s: string | null) => (s ?? "").trim();
     const join = (parts: string[]) => parts.filter((p) => p !== "").join("  |  ");
     const phone = clean(company.phone);
     const email = clean(company.email);
     const instagram = clean(company.instagram);
     const website = clean(company.website);
     const lines = [
          clean(company.address),
          join([phone ? `Hotline: ${phone}` : "", email ? `Email: ${email}` : ""]),
          join([instagram ? `Instagram: ${instagram}` : "", website ? `Website: ${website}` : ""]),
     ].filter((l) => l !== "");
     return { name: company.name, lines };
}

type Line =
     | { kind: "head"; no: number; period: string; service: string }
     | { kind: "route"; text: string }
     | { kind: "detail"; description: string; qty: number; unitPrice: bigint };

export function buildInvoiceSheet(input: InvoiceSheetInput): InvoiceSheetModel {
     const cells: SheetCell[] = [];
     const add = (ref: string, style: SheetStyle, value: string | number): void => {
          cells.push({ ref, style, value });
     };
     const addFormula = (ref: string, style: SheetStyle, formula: string, result: bigint): void => {
          cells.push({ ref, style, formula, result: toExcelNumber(result) });
     };

     // Judul, nomor, penerima
     add("A6", "title", "INVOICE");
     add("F6", "metaRight", `NO.INV: ${input.code}`);
     add("A7", "metaLeft", `To    : ${input.customerName}`);
     add("F7", "metaRight", `DATE. INV: ${formatTanggalMurni(input.invoiceDate)}`);
     add("A10", "metaLeft", `Attention :${input.contactPerson ? ` ${input.contactPerson}` : ""}`);
     add("A11", "metaLeft", `Mobile:${input.customerPhone ? ` ${input.customerPhone}` : ""}`);

     HEADERS.forEach((h, i) => add(`${COLUMNS[i]}13`, "head", h));

     // Baris isi tabel
     const lines: Line[] = [];
     let subtotal = BigInt(0);
     input.groups.forEach((g, gi) => {
          lines.push({
               kind: "head",
               no: gi + 1,
               period: formatPeriode(g.periodStart, g.periodEnd),
               service: g.serviceName,
          });
          const route = (g.route ?? "").trim();
          if (route !== "") lines.push({ kind: "route", text: `Rute : ${route}` });
          for (const item of g.items) {
               lines.push({ kind: "detail", ...item });
               subtotal += itemAmount(item);
          }
     });

     let row = FIRST_TABLE_ROW;
     for (const line of lines) {
          if (line.kind === "head") {
               add(`A${row}`, "no", line.no);
               if (line.period !== "") add(`B${row}`, "text", line.period);
               add(`C${row}`, "text", line.service);
          } else if (line.kind === "route") {
               add(`C${row}`, "text", line.text);
          } else {
               add(`C${row}`, "text", line.description);
               add(`D${row}`, "qty", line.qty);
               add(`E${row}`, "money", toExcelNumber(line.unitPrice));
               addFormula(`F${row}`, "money", `D${row}*E${row}`, itemAmount(line));
          }
          row++;
     }

     // Area bawah tabel: Note, Down Payment (tabel memanjang bila item banyak)
     const upperRows = Math.max(MIN_ITEM_ROWS, lines.length);
     const noteRow = FIRST_TABLE_ROW + upperRows;
     const noteLines = input.notes ? wrapText(input.notes, NOTE_WIDTH) : [];
     const noteBlock = Math.max(MIN_NOTE_LINES, noteLines.length);
     const dpRow = noteRow + noteBlock + 1;
     const tableLastRow = dpRow + 1;

     add(`C${noteRow}`, "text", "Note:");
     noteLines.forEach((t, i) => add(`C${noteRow + 1 + i}`, "note", t));
     add(`C${dpRow}`, "text", "Down Payment");
     if (input.downPayment > BigInt(0)) {
          add(`F${dpRow}`, "money", -toExcelNumber(input.downPayment));
     }

     // Total (dan subtotal, diskon, PPN bila dipakai)
     const tax = input.tax;
     const hasDiscount = input.discount > BigInt(0);
     const hasExtras = hasDiscount || tax !== null;
     const totals = calcInvoiceTotals(subtotal, input.discount, tax);

     let totalRow: number;
     let totalFormula: string;
     if (!hasExtras) {
          totalRow = tableLastRow + 1;
          totalFormula = `SUM(F${FIRST_TABLE_ROW}:F${tableLastRow})`;
     } else {
          let r = tableLastRow + 1;
          const subRow = r++;
          add(`E${subRow}`, "sumLabel", "Subtotal");
          addFormula(`F${subRow}`, "sumValue", `SUM(F${FIRST_TABLE_ROW}:F${dpRow - 1})`, subtotal);

          let discRow: number | null = null;
          if (hasDiscount) {
               discRow = r++;
               add(`E${discRow}`, "sumLabel", "Diskon");
               add(`F${discRow}`, "discountValue", toExcelNumber(input.discount));
          }

          const base = discRow !== null ? `(F${subRow}-F${discRow})` : `F${subRow}`;
          let taxRow: number | null = null;
          if (tax) {
               taxRow = r++;
               const rate = formatRate(tax.rateBp);
               if (tax.mode === "DITAMBAH") {
                    add(`E${taxRow}`, "sumLabel", `PPN ${rate}%`);
                    addFormula(`F${taxRow}`, "sumValue", `ROUND(${base}*${tax.rateBp}/10000,0)`, totals.taxAmount);
               } else {
                    add(`E${taxRow}`, "sumLabel", `PPN ${rate}% (sudah termasuk)`);
                    addFormula(
                         `F${taxRow}`,
                         "sumValue",
                         `${base}-ROUND(${base}*10000/${10000 + tax.rateBp},0)`,
                         totals.taxAmount,
                    );
               }
          }

          totalRow = r;
          totalFormula =
               `F${subRow}` +
               (discRow !== null ? `-F${discRow}` : "") +
               (taxRow !== null && tax?.mode === "DITAMBAH" ? `+F${taxRow}` : "") +
               `+F${dpRow}`;
     }
     add(`E${totalRow}`, "totalLabel", "Total");
     addFormula(`F${totalRow}`, "totalValue", totalFormula, totals.total - input.downPayment);

     // Rekening dan pembuat
     const footerRow = totalRow + 2;
     add(`A${footerRow}`, "bankHead", "OUR BANK ACCOUNT :");
     add(`D${footerRow}`, "bankHead", "Made by:");

     const bankLines: string[] = [];
     for (const b of input.banks) {
          const label = (b.bankName ?? "").trim() || b.name;
          const account = (b.accountNumber ?? "").trim();
          bankLines.push(account ? `${label} : ${account}` : label);
          const holder = (b.accountHolder ?? "").trim();
          if (holder) bankLines.push(`    a/n ${holder}`);
     }
     bankLines.forEach((t, i) => add(`A${footerRow + 1 + i}`, "bank", t));

     const nameRow = footerRow + Math.max(5, bankLines.length + 1);
     const makerName = (input.company.invoiceMakerName ?? "").trim();
     const makerTitle = (input.company.invoiceMakerTitle ?? "").trim();
     if (makerName) add(`D${nameRow}`, "bank", makerName);
     if (makerTitle) add(`D${nameRow + 1}`, "bank", makerTitle);

     const lastRow = Math.max(footerRow + bankLines.length, nameRow + 1);

     return {
          cells,
          kop: buildKop(input.company),
          tableFirstRow: FIRST_TABLE_ROW,
          tableLastRow,
          totalRow,
          printLastRow: lastRow + 1,
     };
}