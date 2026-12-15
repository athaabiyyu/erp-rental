import { describe, expect, it } from "vitest";
import { calcInvoiceTotals, parseRateToBp, totalsOfInvoice } from "./invoice-calc";

describe("invoice-calc", () => {
     it("tanpa PPN: total = subtotal - diskon", () => {
          const t = calcInvoiceTotals(BigInt(1600000), BigInt(100000), null);
          expect(t.taxAmount).toBe(BigInt(0));
          expect(t.total).toBe(BigInt(1500000));
     });

     it("PPN ditambah di atas harga", () => {
          const t = calcInvoiceTotals(BigInt(1000000), BigInt(0), { rateBp: 1100, mode: "DITAMBAH" });
          expect(t.taxAmount).toBe(BigInt(110000));
          expect(t.total).toBe(BigInt(1110000));
     });

     it("PPN sudah termasuk: total tetap, pajak dipisahkan", () => {
          const t = calcInvoiceTotals(BigInt(1110000), BigInt(0), { rateBp: 1100, mode: "TERMASUK" });
          expect(t.taxAmount).toBe(BigInt(110000));
          expect(t.total).toBe(BigInt(1110000));
     });

     it("pembulatan pajak setengah ke atas", () => {
          const t = calcInvoiceTotals(BigInt(1000005), BigInt(0), { rateBp: 1100, mode: "DITAMBAH" });
          expect(t.taxAmount).toBe(BigInt(110001));
     });

     it("diskon dikurangi sebelum pajak dihitung", () => {
          const t = calcInvoiceTotals(BigInt(1100000), BigInt(100000), { rateBp: 1100, mode: "DITAMBAH" });
          expect(t.afterDiscount).toBe(BigInt(1000000));
          expect(t.total).toBe(BigInt(1110000));
     });

     it("totalsOfInvoice menjumlah item lalu menerapkan diskon dan pajak", () => {
          const t = totalsOfInvoice({
               discount: BigInt(100000),
               taxEnabled: true,
               taxRateBp: 1100,
               taxMode: "DITAMBAH",
               groups: [
                    { items: [{ qty: 2, unitPrice: BigInt(500000) }] },
                    { items: [{ qty: 1, unitPrice: BigInt(100000) }] },
               ],
          });
          expect(t.subtotal).toBe(BigInt(1100000));
          expect(t.taxAmount).toBe(BigInt(110000));
          expect(t.total).toBe(BigInt(1110000));
     });

     it("parseRateToBp menerima angka valid", () => {
          expect(parseRateToBp("11")).toBe(1100);
          expect(parseRateToBp("11,5")).toBe(1150);
          expect(parseRateToBp("12.25")).toBe(1225);
     });

     it("parseRateToBp menolak input tidak valid", () => {
          for (const bad of ["", "0", "abc", "101", "1,234", "-5"]) {
               expect(parseRateToBp(bad)).toBeNull();
          }
     });
});