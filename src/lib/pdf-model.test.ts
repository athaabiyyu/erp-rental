import { describe, expect, it } from "vitest";
import type { InvoiceSheetInput } from "./invoice-sheet";
import { buildPdfModel, formatPdfNumber } from "./pdf-model";

const D = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));

function makeInput(overrides: Partial<InvoiceSheetInput> = {}): InvoiceSheetInput {
     return {
          code: "INV-2026-0001",
          invoiceDate: D(2026, 12, 2),
          customerName: "Ridwan",
          contactPerson: "Hollywing",
          customerPhone: null,
          notes: null,
          discount: BigInt(0),
          downPayment: BigInt(0),
          tax: null,
          groups: [
               {
                    periodStart: D(2026, 10, 1),
                    periodEnd: D(2026, 10, 5),
                    serviceName: "Sewa Innova Reborn",
                    route: "Surabaya - Jakarta",
                    items: [
                         { description: "Start  : Sby - Bandara Juanda", qty: 2, unitPrice: BigInt(750000) },
                         { description: "Start  : Bandara Sby - Jakarta", qty: 1, unitPrice: BigInt(2500000) },
                    ],
               },
          ],
          company: {
               name: "Raincar Nation Indonesia",
               address: null,
               phone: null,
               email: null,
               instagram: null,
               website: null,
               invoiceMakerName: "Anggie Yulistya",
               invoiceMakerTitle: "Finance Dept.",
          },
          banks: [
               { name: "BCA", bankName: "BCA", accountNumber: "1991703981", accountHolder: "Zainudin" },
               { name: "Mandiri", bankName: "Mandiri", accountNumber: "1440025781649", accountHolder: "Zainudin" },
          ],
          ...overrides,
     };
}

const SINGLE_GROUP = [
     {
          periodStart: null,
          periodEnd: null,
          serviceName: "Layanan",
          route: null,
          items: [{ description: "Paket", qty: 1, unitPrice: BigInt(1000000) }],
     },
];

describe("pdf-model", () => {
     it("menyusun baris tabel per kelompok", () => {
          const m = buildPdfModel(makeInput(), { kind: "INVOICE" });
          expect(m.rows).toHaveLength(4);
          expect(m.rows[0]).toEqual({ kind: "head", no: 1, period: "01-05/10/2026", service: "Sewa Innova Reborn" });
          expect(m.rows[1]).toEqual({ kind: "route", text: "Rute : Surabaya - Jakarta" });
          expect(m.rows[2]).toEqual({
               kind: "detail",
               description: "Start  : Sby - Bandara Juanda",
               qty: 2,
               price: "750.000",
               amount: "1.500.000",
          });
          expect(m.rows[3]).toMatchObject({ kind: "detail", qty: 1, price: "2.500.000", amount: "2.500.000" });
     });

     it("mengisi judul, penerima, rekening, dan pembuat untuk invoice", () => {
          const m = buildPdfModel(makeInput(), { kind: "INVOICE" });
          expect(m.title).toBe("INVOICE");
          expect(m.numberLabel).toBe("NO.INV: INV-2026-0001");
          expect(m.dateLabel).toBe("DATE. INV: 02/12/2026");
          expect(m.validUntilLabel).toBeNull();
          expect(m.to).toBe("Ridwan");
          expect(m.attention).toBe("Hollywing");
          expect(m.mobile).toBe("");
          expect(m.bankLines).toEqual([
               "BCA : 1991703981",
               "a/n Zainudin",
               "Mandiri : 1440025781649",
               "a/n Zainudin",
          ]);
          expect(m.makerName).toBe("Anggie Yulistya");
          expect(m.makerTitle).toBe("Finance Dept.");
          expect(m.kop.name).toBe("Raincar Nation Indonesia");
     });

     it("tanpa diskon, pajak, dan DP hanya ada satu baris Total", () => {
          const m = buildPdfModel(makeInput(), { kind: "INVOICE" });
          expect(m.summary).toEqual([{ label: "Total", value: "4.000.000", strong: true }]);
     });

     it("diskon, PPN ditambah, dan DP mengikuti hitungan Excel", () => {
          const m = buildPdfModel(
               makeInput({
                    groups: SINGLE_GROUP,
                    discount: BigInt(100000),
                    tax: { rateBp: 1100, mode: "DITAMBAH" },
                    downPayment: BigInt(300000),
               }),
               { kind: "INVOICE" },
          );
          expect(m.summary).toEqual([
               { label: "Subtotal", value: "1.000.000", strong: false },
               { label: "Diskon", value: "-100.000", strong: false },
               { label: "PPN 11%", value: "99.000", strong: false },
               { label: "Down Payment", value: "-300.000", strong: false },
               { label: "Total", value: "699.000", strong: true },
          ]);
     });

     it("PPN sudah termasuk tidak menambah total", () => {
          const m = buildPdfModel(
               makeInput({
                    groups: SINGLE_GROUP,
                    discount: BigInt(100000),
                    tax: { rateBp: 1100, mode: "TERMASUK" },
               }),
               { kind: "INVOICE" },
          );
          expect(m.summary).toEqual([
               { label: "Subtotal", value: "1.000.000", strong: false },
               { label: "Diskon", value: "-100.000", strong: false },
               { label: "PPN 11% (sudah termasuk)", value: "89.189", strong: false },
               { label: "Total", value: "900.000", strong: true },
          ]);
     });

     it("quotation memakai judul sendiri, tanpa rekening dan DP", () => {
          const m = buildPdfModel(makeInput({ code: "QUO-2026-0001", downPayment: BigInt(500000) }), {
               kind: "QUOTATION",
               validUntil: D(2026, 12, 16),
          });
          expect(m.title).toBe("QUOTATION");
          expect(m.numberLabel).toBe("NO.QUO: QUO-2026-0001");
          expect(m.dateLabel).toBe("DATE. QUO: 02/12/2026");
          expect(m.validUntilLabel).toBe("Berlaku sampai: 16/12/2026");
          expect(m.bankLines).toEqual([]);
          expect(m.summary).toEqual([{ label: "Total", value: "4.000.000", strong: true }]);
     });

     it("formatPdfNumber memakai titik ribuan dan tanda minus", () => {
          expect(formatPdfNumber(BigInt(0))).toBe("0");
          expect(formatPdfNumber(BigInt(850000))).toBe("850.000");
          expect(formatPdfNumber(BigInt(-1500000))).toBe("-1.500.000");
     });
});