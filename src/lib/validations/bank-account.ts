import { z } from "zod";
import { isValidRupiahInput } from "@/lib/money";

export const BANK_ACCOUNT_TYPES = ["KAS", "BANK"] as const;
export type BankAccountTypeValue = (typeof BANK_ACCOUNT_TYPES)[number];

export const BANK_ACCOUNT_TYPE_LABEL: Record<BankAccountTypeValue, string> = {
     KAS: "Kas",
     BANK: "Bank",
};

export const bankAccountSchema = z
     .object({
          name: z.string().trim().min(1, "Nama wajib diisi").max(120, "Maksimal 120 karakter"),
          type: z.enum(BANK_ACCOUNT_TYPES),
          bankName: z.string().trim().max(80, "Maksimal 80 karakter"),
          accountNumber: z.string().trim().max(40, "Maksimal 40 karakter"),
          accountHolder: z.string().trim().max(120, "Maksimal 120 karakter"),
          // Kosong dianggap Rp 0. Tidak boleh minus.
          openingBalance: z
               .string()
               .trim()
               .refine(
                    (v) => v === "" || isValidRupiahInput(v),
                    "Saldo awal harus angka bulat tanpa minus, mis. 5000000 atau 5.000.000",
               ),
          showOnInvoice: z.boolean(),
     })
     .superRefine((v, ctx) => {
          if (v.type !== "BANK") return;
          if (!v.bankName) {
               ctx.addIssue({ code: "custom", path: ["bankName"], message: "Nama bank wajib diisi untuk rekening bank" });
          }
          if (!v.accountNumber) {
               ctx.addIssue({ code: "custom", path: ["accountNumber"], message: "Nomor rekening wajib diisi untuk rekening bank" });
          }
          if (!v.accountHolder) {
               ctx.addIssue({ code: "custom", path: ["accountHolder"], message: "Atas nama wajib diisi untuk rekening bank" });
          }
     });

export type BankAccountInput = z.infer<typeof bankAccountSchema>;