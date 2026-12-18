import { z } from "zod";
import { isValidDateInput } from "../date-input";
import { parseRupiahInput } from "../money";

export const EXPENSE_CATEGORIES = [
     "OPERASIONAL",
     "ADMINISTRASI",
     "UTILITAS",
     "PEMASARAN",
     "PAJAK",
     "TRANSPORTASI",
     "LAINNYA",
] as const;
export type ExpenseCategoryValue = (typeof EXPENSE_CATEGORIES)[number];

export const EXPENSE_CATEGORY_LABEL: Record<ExpenseCategoryValue, string> = {
     OPERASIONAL: "Operasional",
     ADMINISTRASI: "Administrasi",
     UTILITAS: "Utilitas",
     PEMASARAN: "Pemasaran",
     PAJAK: "Pajak",
     TRANSPORTASI: "Transportasi",
     LAINNYA: "Lainnya",
};

const requiredDate = z
     .string()
     .trim()
     .min(1, "Tanggal wajib diisi.")
     .refine(isValidDateInput, "Tanggal tidak valid.");

const positiveAmount = z
     .string()
     .trim()
     .min(1, "Jumlah wajib diisi.")
     .refine((value) => {
          const amount = parseRupiahInput(value);
          return amount !== null && amount > BigInt(0);
     }, "Jumlah tidak valid (harus lebih dari 0, maksimal 15 digit).");

export const expenseSchema = z.object({
     category: z.enum(EXPENSE_CATEGORIES),
     description: z.string().trim().min(1, "Deskripsi wajib diisi.").max(200, "Maksimal 200 karakter."),
     amount: positiveAmount,
     expenseDate: requiredDate,
     bankAccountId: z.string().trim().min(1, "Rekening wajib dipilih."),
     notes: z.string().trim().max(1000, "Maksimal 1000 karakter."),
});
export type ExpenseValues = z.infer<typeof expenseSchema>;

export const transferSchema = z
     .object({
          transactionDate: requiredDate,
          amount: positiveAmount,
          fromBankAccountId: z.string().trim().min(1, "Rekening asal wajib dipilih."),
          toBankAccountId: z.string().trim().min(1, "Rekening tujuan wajib dipilih."),
          notes: z.string().trim().max(1000, "Maksimal 1000 karakter."),
     })
     .superRefine((value, ctx) => {
          if (value.fromBankAccountId === value.toBankAccountId) {
               ctx.addIssue({
                    code: "custom",
                    path: ["toBankAccountId"],
                    message: "Rekening asal dan tujuan harus berbeda.",
               });
          }
     });
export type TransferValues = z.infer<typeof transferSchema>;

const signedBalance = z
     .string()
     .trim()
     .regex(/^-?\d{1,15}$/, "Saldo harus angka bulat Rupiah, maksimal 15 digit.");

export const reconciliationSchema = z
     .object({
          bankAccountId: z.string().trim().min(1, "Rekening wajib dipilih."),
          periodStart: requiredDate,
          periodEnd: requiredDate,
          statementBalance: signedBalance,
          notes: z.string().trim().max(1000, "Maksimal 1000 karakter."),
     })
     .superRefine((value, ctx) => {
          if (value.periodStart > value.periodEnd) {
               ctx.addIssue({
                    code: "custom",
                    path: ["periodEnd"],
                    message: "Tanggal akhir periode tidak boleh sebelum tanggal awal.",
               });
          }
     });
export type ReconciliationValues = z.infer<typeof reconciliationSchema>;

export const reconciliationMovementSchema = z.object({
     reconciliationId: z.string().min(1),
     sourceType: z.enum(["PAYMENT", "COST_ITEM", "EXPENSE", "CASH_TRANSACTION"]),
     sourceId: z.string().min(1),
});
export type ReconciliationMovementValues = z.infer<typeof reconciliationMovementSchema>;
