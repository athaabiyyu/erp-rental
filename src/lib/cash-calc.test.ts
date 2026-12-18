import { describe, expect, it } from "vitest";
import { cashBalance, cashTotals, sortCashMovements, withRunningBalances, type CashMovement } from "./cash-calc";

describe("cash-calc", () => {
     it("menghitung total dan saldo dengan BigInt tanpa kehilangan presisi", () => {
          const movements: CashMovement[] = [
               { id: "in", date: "2026-01-02", direction: "MASUK", amount: BigInt("9007199254740993"), description: "Pembayaran" },
               { id: "out", date: "2026-01-03", direction: "KELUAR", amount: BigInt("9007199254740995"), description: "Biaya" },
          ];

          expect(cashTotals(BigInt(10), movements)).toEqual({
               totalIn: BigInt("9007199254740993"),
               totalOut: BigInt("9007199254740995"),
               balance: BigInt(8),
          });
          expect(cashBalance(BigInt(10), BigInt("9007199254740993"), BigInt("9007199254740995"))).toBe(BigInt(8));
     });

     it("mengurutkan tanggal dan mutasi dengan tanggal sama secara konsisten", () => {
          const movements: CashMovement[] = [
               { id: "z-out", date: "2026-01-01", direction: "KELUAR", amount: BigInt(20), description: "Biaya" },
               { id: "b-in", date: "2026-01-01", direction: "MASUK", amount: BigInt(50), description: "Pembayaran" },
               { id: "a-in", date: "2026-01-01", direction: "MASUK", amount: BigInt(10), description: "Pembayaran" },
          ];

          expect(sortCashMovements(movements).map((movement) => movement.id)).toEqual(["a-in", "b-in", "z-out"]);
     });

     it("menghitung saldo berjalan dari saldo awal, termasuk saldo negatif", () => {
          const movements: CashMovement[] = [
               { id: "out", date: "2026-01-02", direction: "KELUAR", amount: BigInt(80), description: "Biaya" },
               { id: "in", date: "2026-01-01", direction: "MASUK", amount: BigInt(25), description: "Pembayaran" },
          ];

          expect(withRunningBalances(BigInt(40), movements).map((movement) => movement.balance)).toEqual([
               BigInt(65),
               BigInt(-15),
          ]);
     });

     it("transfer antara dua rekening tidak mengubah total saldo gabungan", () => {
          const amount = BigInt(750000);
          const sourceBalance = cashTotals(BigInt(900000), [
               { id: "transfer-out", date: "2026-01-01", direction: "KELUAR", amount, description: "Transfer" },
          ]).balance;
          const destinationBalance = cashTotals(BigInt(100000), [
               { id: "transfer-in", date: "2026-01-01", direction: "MASUK", amount, description: "Transfer" },
          ]).balance;

          expect(sourceBalance).toBe(BigInt(150000));
          expect(destinationBalance).toBe(BigInt(850000));
          expect(sourceBalance + destinationBalance).toBe(BigInt(1000000));
     });
});
