import { formatPeriode, formatTanggalMurni } from "./format";
import { calcInvoiceTotals } from "./invoice-calc";
import { buildKop, type InvoiceSheetInput } from "./invoice-sheet";
import { itemAmount } from "./quotation-calc";

export type PdfKind = "INVOICE" | "QUOTATION";

export type PdfRow =
     | { kind: "head"; no: number; period: string; service: string }
     | { kind: "route"; text: string }
     | { kind: "detail"; description: string; qty: number; price: string; amount: string };

export type PdfSummaryLine = { label: string; value: string; strong: boolean };

export type PdfModel = {
     kind: PdfKind;
     title: string;
     numberLabel: string;
     dateLabel: string;
     validUntilLabel: string | null;
     to: string;
     attention: string;
     mobile: string;
     rows: PdfRow[];
     note: string | null;
     summary: PdfSummaryLine[];
     bankLines: string[];
     makerName: string;
     makerTitle: string;
     kop: { name: string; lines: string[] };
};

/** Angka dengan titik ribuan tanpa simbol Rp. Negatif diberi tanda minus. */
export function formatPdfNumber(n: bigint): string {
     const negative = n < BigInt(0);
     const digits = (negative ? -n : n).toString();
     const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
     return negative ? `-${grouped}` : grouped;
}

function formatRate(bp: number): string {
     return (bp / 100).toString().replace(".", ",");
}

/**
 * Susun model PDF dari data yang sama dengan lembar Excel.
 * Quotation: DP dan rekening diabaikan, sesuai keputusan 3F.
 */
export function buildPdfModel(
     input: InvoiceSheetInput,
     opts: { kind: PdfKind; validUntil?: Date | null },
): PdfModel {
     const isInvoice = opts.kind === "INVOICE";

     const rows: PdfRow[] = [];
     let subtotal = BigInt(0);
     input.groups.forEach((g, gi) => {
          rows.push({
               kind: "head",
               no: gi + 1,
               period: formatPeriode(g.periodStart, g.periodEnd),
               service: g.serviceName,
          });
          const route = (g.route ?? "").trim();
          if (route !== "") rows.push({ kind: "route", text: `Rute : ${route}` });
          for (const item of g.items) {
               const amount = itemAmount(item);
               subtotal += amount;
               rows.push({
                    kind: "detail",
                    description: item.description,
                    qty: item.qty,
                    price: formatPdfNumber(item.unitPrice),
                    amount: formatPdfNumber(amount),
               });
          }
     });

     const tax = input.tax;
     const hasDiscount = input.discount > BigInt(0);
     const downPayment = isInvoice ? input.downPayment : BigInt(0);
     const totals = calcInvoiceTotals(subtotal, input.discount, tax);

     const summary: PdfSummaryLine[] = [];
     if (hasDiscount || tax !== null) {
          summary.push({ label: "Subtotal", value: formatPdfNumber(subtotal), strong: false });
     }
     if (hasDiscount) {
          summary.push({ label: "Diskon", value: formatPdfNumber(-input.discount), strong: false });
     }
     if (tax) {
          const rate = formatRate(tax.rateBp);
          summary.push({
               label: tax.mode === "TERMASUK" ? `PPN ${rate}% (sudah termasuk)` : `PPN ${rate}%`,
               value: formatPdfNumber(totals.taxAmount),
               strong: false,
          });
     }
     if (downPayment > BigInt(0)) {
          summary.push({ label: "Down Payment", value: formatPdfNumber(-downPayment), strong: false });
     }
     summary.push({ label: "Total", value: formatPdfNumber(totals.total - downPayment), strong: true });

     const bankLines: string[] = [];
     if (isInvoice) {
          for (const b of input.banks) {
               const label = (b.bankName ?? "").trim() || b.name;
               const account = (b.accountNumber ?? "").trim();
               bankLines.push(account ? `${label} : ${account}` : label);
               const holder = (b.accountHolder ?? "").trim();
               if (holder) bankLines.push(`a/n ${holder}`);
          }
     }

     const short = isInvoice ? "INV" : "QUO";
     const note = (input.notes ?? "").trim();

     return {
          kind: opts.kind,
          title: isInvoice ? "INVOICE" : "QUOTATION",
          numberLabel: `NO.${short}: ${input.code}`,
          dateLabel: `DATE. ${short}: ${formatTanggalMurni(input.invoiceDate)}`,
          validUntilLabel:
               !isInvoice && opts.validUntil ? `Berlaku sampai: ${formatTanggalMurni(opts.validUntil)}` : null,
          to: input.customerName,
          attention: input.contactPerson ?? "",
          mobile: input.customerPhone ?? "",
          rows,
          note: note === "" ? null : note,
          summary,
          bankLines,
          makerName: (input.company.invoiceMakerName ?? "").trim(),
          makerTitle: (input.company.invoiceMakerTitle ?? "").trim(),
          kop: buildKop(input.company),
     };
}