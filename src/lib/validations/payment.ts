import { z } from "zod";
import { parseDateInput } from "../date-input";
import { parseRupiahInput } from "../money";

export const PAYMENT_TYPES = ["DP", "CICILAN", "PELUNASAN"] as const;
export type PaymentTypeValue = (typeof PAYMENT_TYPES)[number];
export const PAYMENT_TYPE_LABEL: Record<PaymentTypeValue, string> = {
     DP: "DP (Down Payment)",
     CICILAN: "Cicilan",
     PELUNASAN: "Pelunasan",
};

export const PAYMENT_METHODS = ["TRANSFER", "TUNAI", "LAINNYA"] as const;
export type PaymentMethodValue = (typeof PAYMENT_METHODS)[number];
export const PAYMENT_METHOD_LABEL: Record<PaymentMethodValue, string> = {
     TRANSFER: "Transfer",
     TUNAI: "Tunai",
     LAINNYA: "Lainnya",
};

export const createPaymentSchema = z.object({
     invoiceId: z.string().min(1, "Invoice tidak valid."),
     paymentDate: z.string().refine((v) => parseDateInput(v) !== null, "Tanggal pembayaran tidak valid."),
     amount: z.string().refine((v) => {
          const n = parseRupiahInput(v);
          return n !== null && n > BigInt(0);
     }, "Jumlah harus berupa angka lebih dari 0."),
     type: z.string().refine((v) => PAYMENT_TYPES.some((t) => t === v), "Tipe pembayaran tidak valid."),
     method: z.string().refine((v) => PAYMENT_METHODS.some((m) => m === v), "Metode pembayaran tidak valid."),
     bankAccountId: z.string().min(1, "Pilih rekening tujuan."),
     notes: z.string().max(500, "Catatan maksimal 500 karakter."),
});

export type CreatePaymentValues = z.infer<typeof createPaymentSchema>;

export const voidPaymentSchema = z.object({
     reason: z
          .string()
          .trim()
          .min(5, "Alasan minimal 5 karakter.")
          .max(500, "Alasan maksimal 500 karakter."),
});

export type VoidPaymentValues = z.infer<typeof voidPaymentSchema>;