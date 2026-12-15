import { describe, expect, it } from "vitest";
import { formatAngka, formatPeriode, formatTanggalMurni } from "./format";
import {
     buildInvoiceSheet,
     toExcelNumber,
     wrapText,
     type InvoiceSheetInput,
     type InvoiceSheetModel,
} from "./invoice-sheet";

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

function find(model: InvoiceSheetModel, ref: string) {
     return model.cells.find((c) => c.ref === ref);
}

const SINGLE_ITEM_GROUP = [
     {
          periodStart: null,
          periodEnd: null,
          serviceName: "Layanan",
          route: null,
          items: [{ description: "Paket", qty: 1, unitPrice: BigInt(1000000) }],
     },
];

describe("invoice-sheet", () => {
     it("mengisi judul, penerima, dan baris tabel seperti contoh", () => {
          const m = buildInvoiceSheet(makeInput());
          expect(find(m, "A6")?.value).toBe("INVOICE");
          expect(find(m, "F6")?.value).toBe("NO.INV: INV-2026-0001");
          expect(find(m, "A7")?.value).toBe("To    : Ridwan");
          expect(find(m, "F7")?.value).toBe("DATE. INV: 02/12/2026");
          expect(find(m, "A10")?.value).toBe("Attention : Hollywing");
          expect(find(m, "A11")?.value).toBe("Mobile:");
          expect(find(m, "A14")?.value).toBe(1);
          expect(find(m, "B14")?.value).toBe("01-05/10/2026");
          expect(find(m, "C14")?.value).toBe("Sewa Innova Reborn");
          expect(find(m, "C15")?.value).toBe("Rute : Surabaya - Jakarta");
          expect(find(m, "D16")?.value).toBe(2);
          expect(find(m, "E16")?.value).toBe(750000);
          expect(find(m, "F16")?.formula).toBe("D16*E16");
          expect(find(m, "F16")?.result).toBe(1500000);
          expect(find(m, "F17")?.result).toBe(2500000);
     });

     it("menaruh Note, Down Payment, dan Total pada posisi contoh", () => {
          const m = buildInvoiceSheet(makeInput());
          expect(find(m, "C31")?.value).toBe("Note:");
          expect(find(m, "C39")?.value).toBe("Down Payment");
          expect(m.tableLastRow).toBe(40);
          expect(m.totalRow).toBe(41);
          expect(find(m, "E41")?.value).toBe("Total");
          expect(find(m, "F41")?.formula).toBe("SUM(F14:F40)");
          expect(find(m, "F41")?.result).toBe(4000000);
     });

     it("menulis rekening bank dan pembuat di bawah total", () => {
          const m = buildInvoiceSheet(makeInput());
          expect(find(m, "A43")?.value).toBe("OUR BANK ACCOUNT :");
          expect(find(m, "D43")?.value).toBe("Made by:");
          expect(find(m, "A44")?.value).toBe("BCA : 1991703981");
          expect(find(m, "A45")?.value).toBe("    a/n Zainudin");
          expect(find(m, "A46")?.value).toBe("Mandiri : 1440025781649");
          expect(find(m, "A47")?.value).toBe("    a/n Zainudin");
          expect(find(m, "D48")?.value).toBe("Anggie Yulistya");
          expect(find(m, "D49")?.value).toBe("Finance Dept.");
          expect(m.printLastRow).toBe(50);
     });

     it("memperpanjang tabel bila item melebihi area tetap", () => {
          const items = Array.from({ length: 20 }, (_, i) => ({
               description: `Item ${i + 1}`,
               qty: 1,
               unitPrice: BigInt(100000),
          }));
          const m = buildInvoiceSheet(
               makeInput({
                    groups: [{ periodStart: null, periodEnd: null, serviceName: "Layanan", route: null, items }],
               }),
          );
          expect(find(m, "C35")?.value).toBe("Note:");
          expect(find(m, "C43")?.value).toBe("Down Payment");
          expect(m.tableLastRow).toBe(44);
          expect(m.totalRow).toBe(45);
          expect(find(m, "F45")?.formula).toBe("SUM(F14:F44)");
          expect(find(m, "F45")?.result).toBe(2000000);
     });

     it("menaruh catatan invoice di bawah Note", () => {
          const m = buildInvoiceSheet(makeInput({ notes: "Harga belum termasuk tol" }));
          expect(find(m, "C31")?.value).toBe("Note:");
          expect(find(m, "C32")?.value).toBe("Harga belum termasuk tol");
     });

     it("menambah baris subtotal, diskon, dan PPN ditambah di atas harga", () => {
          const m = buildInvoiceSheet(
               makeInput({
                    groups: SINGLE_ITEM_GROUP,
                    discount: BigInt(100000),
                    tax: { rateBp: 1100, mode: "DITAMBAH" },
               }),
          );
          expect(find(m, "E41")?.value).toBe("Subtotal");
          expect(find(m, "F41")?.formula).toBe("SUM(F14:F38)");
          expect(find(m, "F41")?.result).toBe(1000000);
          expect(find(m, "E42")?.value).toBe("Diskon");
          expect(find(m, "F42")?.value).toBe(100000);
          expect(find(m, "E43")?.value).toBe("PPN 11%");
          expect(find(m, "F43")?.formula).toBe("ROUND((F41-F42)*1100/10000,0)");
          expect(find(m, "F43")?.result).toBe(99000);
          expect(m.totalRow).toBe(44);
          expect(find(m, "F44")?.formula).toBe("F41-F42+F43+F39");
          expect(find(m, "F44")?.result).toBe(999000);
     });

     it("PPN sudah termasuk tidak menambah total", () => {
          const m = buildInvoiceSheet(
               makeInput({
                    groups: SINGLE_ITEM_GROUP,
                    discount: BigInt(100000),
                    tax: { rateBp: 1100, mode: "TERMASUK" },
               }),
          );
          expect(find(m, "E43")?.value).toBe("PPN 11% (sudah termasuk)");
          expect(find(m, "F43")?.formula).toBe("(F41-F42)-ROUND((F41-F42)*10000/11100,0)");
          expect(find(m, "F43")?.result).toBe(89189);
          expect(find(m, "F44")?.formula).toBe("F41-F42+F39");
          expect(find(m, "F44")?.result).toBe(900000);
     });

     it("wrapText memecah teks per kata sesuai lebar", () => {
          expect(wrapText("aaa bbb ccc", 7)).toEqual(["aaa bbb", "ccc"]);
          expect(wrapText("baris satu\nbaris dua", 30)).toEqual(["baris satu", "baris dua"]);
     });

     it("wrapText memotong kata yang lebih panjang dari lebar", () => {
          expect(wrapText("abcdefghij", 4)).toEqual(["abcd", "efgh", "ij"]);
     });

     it("toExcelNumber menolak nominal di atas batas aman", () => {
          expect(toExcelNumber(BigInt(1500))).toBe(1500);
          expect(() => toExcelNumber(BigInt("9007199254740993"))).toThrow();
     });
});

describe("format tanggal dan angka invoice", () => {
     it("formatTanggalMurni dd/mm/yyyy tanpa bergeser hari", () => {
          expect(formatTanggalMurni(D(2026, 12, 2))).toBe("02/12/2026");
     });

     it("formatPeriode mengikuti gaya contoh", () => {
          expect(formatPeriode(D(2026, 10, 1), D(2026, 10, 5))).toBe("01-05/10/2026");
          expect(formatPeriode(D(2026, 9, 30), D(2026, 10, 2))).toBe("30/09/2026-02/10/2026");
          expect(formatPeriode(D(2026, 11, 26), D(2026, 11, 26))).toBe("26/11/2026");
          expect(formatPeriode(D(2026, 11, 26), null)).toBe("26/11/2026");
          expect(formatPeriode(null, null)).toBe("");
     });

     it("formatAngka memakai titik ribuan tanpa simbol Rp", () => {
          expect(formatAngka(850000)).toBe("850.000");
     });
});
describe("invoice-sheet down payment", () => {
     it("mengisi baris Down Payment negatif dan mengurangi Total", () => {
          const m = buildInvoiceSheet(makeInput({ downPayment: BigInt(1000000) }));
          expect(find(m, "F39")?.value).toBe(-1000000);
          expect(find(m, "F41")?.formula).toBe("SUM(F14:F40)");
          expect(find(m, "F41")?.result).toBe(3000000);
     });

     it("Total dengan diskon dan PPN ikut dikurangi DP", () => {
          const m = buildInvoiceSheet(
               makeInput({
                    groups: SINGLE_ITEM_GROUP,
                    discount: BigInt(100000),
                    tax: { rateBp: 1100, mode: "DITAMBAH" },
                    downPayment: BigInt(300000),
               }),
          );
          expect(find(m, "F39")?.value).toBe(-300000);
          expect(find(m, "F44")?.formula).toBe("F41-F42+F43+F39");
          expect(find(m, "F44")?.result).toBe(699000);
     });
});