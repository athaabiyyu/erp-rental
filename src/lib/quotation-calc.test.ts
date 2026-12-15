import { describe, expect, it } from "vitest";
import {
     isDiscountValid,
     itemAmount,
     itemsSubtotal,
     quotationSubtotal,
     quotationTotal,
} from "./quotation-calc";

describe("quotation-calc", () => {
     it("menghitung amount = qty x harga", () => {
          expect(itemAmount({ qty: 2, unitPrice: BigInt(850000) })).toBe(BigInt(1700000));
     });

     it("tidak kehilangan presisi di atas batas angka aman JavaScript", () => {
          const result = itemAmount({ qty: 3, unitPrice: BigInt("4000000000000001") });
          expect(result).toBe(BigInt("12000000000000003"));
     });

     it("menjumlah subtotal satu kelompok", () => {
          const items = [
               { qty: 1, unitPrice: BigInt(850000) },
               { qty: 1, unitPrice: BigInt(750000) },
          ];
          expect(itemsSubtotal(items)).toBe(BigInt(1600000));
     });

     it("menjumlah subtotal beberapa kelompok", () => {
          const groups = [
               { items: [{ qty: 2, unitPrice: BigInt(500000) }] },
               { items: [{ qty: 1, unitPrice: BigInt(250000) }] },
          ];
          expect(quotationSubtotal(groups)).toBe(BigInt(1250000));
     });

     it("subtotal kosong = 0", () => {
          expect(quotationSubtotal([])).toBe(BigInt(0));
     });

     it("total = subtotal - diskon", () => {
          expect(quotationTotal(BigInt(1600000), BigInt(100000))).toBe(BigInt(1500000));
     });

     it("diskon valid antara 0 dan subtotal", () => {
          expect(isDiscountValid(BigInt(1000), BigInt(0))).toBe(true);
          expect(isDiscountValid(BigInt(1000), BigInt(1000))).toBe(true);
          expect(isDiscountValid(BigInt(1000), BigInt(1001))).toBe(false);
          expect(isDiscountValid(BigInt(1000), BigInt(-1))).toBe(false);
     });
});