import { describe, expect, it } from "vitest";
import { expenseSchema, reconciliationSchema, transferSchema } from "./finance";

const validExpense = {
     category: "UTILITAS",
     description: "Internet kantor",
     amount: "250000",
     expenseDate: "2026-12-17",
     bankAccountId: "account-1",
     notes: "",
};

describe("finance validations", () => {
     it("mewajibkan rekening dan tanggal pada pengeluaran tunai", () => {
          expect(expenseSchema.safeParse(validExpense).success).toBe(true);
          expect(expenseSchema.safeParse({ ...validExpense, bankAccountId: "" }).success).toBe(false);
          expect(expenseSchema.safeParse({ ...validExpense, expenseDate: "2026-02-31" }).success).toBe(false);
     });

     it("menolak transfer ke rekening asal yang sama", () => {
          const values = {
               transactionDate: "2026-12-17",
               amount: "100000",
               fromBankAccountId: "account-1",
               toBankAccountId: "account-1",
               notes: "",
          };

          expect(transferSchema.safeParse(values).success).toBe(false);
          expect(transferSchema.safeParse({ ...values, toBankAccountId: "account-2" }).success).toBe(true);
     });

     it("menolak nilai nol, negatif, atau bukan rupiah bulat", () => {
          expect(expenseSchema.safeParse({ ...validExpense, amount: "0" }).success).toBe(false);
          expect(expenseSchema.safeParse({ ...validExpense, amount: "-1" }).success).toBe(false);
          expect(expenseSchema.safeParse({ ...validExpense, amount: "1.5" }).success).toBe(false);
     });

     it("menerima saldo koran negatif dan menolak periode terbalik", () => {
          const values = {
               bankAccountId: "account-1",
               periodStart: "2026-12-01",
               periodEnd: "2026-12-31",
               statementBalance: "-250000",
               notes: "",
          };
          expect(reconciliationSchema.safeParse(values).success).toBe(true);
          expect(reconciliationSchema.safeParse({ ...values, periodEnd: "2026-11-30" }).success).toBe(false);
     });
});
