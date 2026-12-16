import { describe, expect, it } from "vitest";
import { formatMarginBp, grossProfit, marginBp, revenueFromTotals, sumAmounts } from "./cost-calc";

describe("cost-calc", () => {
     it("pendapatan tanpa PPN = total - pajak (mode TERMASUK)", () => {
          expect(revenueFromTotals({ total: BigInt(2450000), taxAmount: BigInt(116667) })).toBe(BigInt(2333333));
     });

     it("pendapatan tanpa PPN = total - pajak (mode DITAMBAH)", () => {
          expect(revenueFromTotals({ total: BigInt(1155000), taxAmount: BigInt(105000) })).toBe(BigInt(1050000));
     });

     it("tanpa PPN pendapatan = total", () => {
          expect(revenueFromTotals({ total: BigInt(1000000), taxAmount: BigInt(0) })).toBe(BigInt(1000000));
     });

     it("menjumlahkan biaya dan menghitung laba kotor", () => {
          const cost = sumAmounts([{ amount: BigInt(300000) }, { amount: BigInt(200000) }]);
          expect(cost).toBe(BigInt(500000));
          expect(grossProfit(BigInt(2333333), cost)).toBe(BigInt(1833333));
     });

     it("margin dasar", () => {
          expect(marginBp(BigInt(250000), BigInt(1000000))).toBe(2500);
          expect(marginBp(BigInt(1833333), BigInt(2333333))).toBe(7857);
     });

     it("margin dibulatkan setengah ke atas, juga untuk negatif", () => {
          expect(marginBp(BigInt(1), BigInt(3))).toBe(3333);
          expect(marginBp(BigInt(2), BigInt(3))).toBe(6667);
          expect(marginBp(BigInt(-1), BigInt(3))).toBe(-3333);
     });

     it("pendapatan 0 menghasilkan null", () => {
          expect(marginBp(BigInt(-500000), BigInt(0))).toBeNull();
     });

     it("format margin", () => {
          expect(formatMarginBp(2500)).toBe("25,00%");
          expect(formatMarginBp(-333)).toBe("-3,33%");
          expect(formatMarginBp(5)).toBe("0,05%");
          expect(formatMarginBp(null)).toBe("-");
     });
});