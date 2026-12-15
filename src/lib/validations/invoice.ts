import { z } from "zod";
import { isValidDateInput } from "@/lib/date-input";
import { parseRateToBp, type TaxModeValue } from "@/lib/invoice-calc";

export const INVOICE_STATUSES = ["TERBIT", "VOID"] as const;
export type InvoiceStatusValue = (typeof INVOICE_STATUSES)[number];

export const INVOICE_STATUS_LABEL: Record<InvoiceStatusValue, string> = {
     TERBIT: "Terbit",
     VOID: "Void",
};

export const TAX_MODES = ["DITAMBAH", "TERMASUK"] as const;

export const TAX_MODE_LABEL: Record<TaxModeValue, string> = {
     DITAMBAH: "Pajak ditambahkan di atas harga",
     TERMASUK: "Harga sudah termasuk pajak",
};

const requiredDate = z
     .string()
     .min(1, "Tanggal wajib diisi")
     .refine((v) => isValidDateInput(v), "Tanggal tidak valid");

export const createInvoiceSchema = z
     .object({
          quotationId: z.string().min(1, "Quotation tidak ditemukan"),
          invoiceDate: requiredDate,
          dueDate: requiredDate,
          taxEnabled: z.boolean(),
          taxRate: z.string().trim(),
          taxMode: z.string(),
          notes: z.string().trim().max(1000, "Maksimal 1000 karakter"),
     })
     .superRefine((v, ctx) => {
          if (v.dueDate < v.invoiceDate) {
               ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["dueDate"],
                    message: "Jatuh tempo tidak boleh sebelum tanggal invoice",
               });
          }
          if (v.taxEnabled) {
               if (parseRateToBp(v.taxRate) === null) {
                    ctx.addIssue({
                         code: z.ZodIssueCode.custom,
                         path: ["taxRate"],
                         message: "Tarif PPN tidak valid (angka 0,01 sampai 100)",
                    });
               }
               if (!TAX_MODES.some((m) => m === v.taxMode)) {
                    ctx.addIssue({
                         code: z.ZodIssueCode.custom,
                         path: ["taxMode"],
                         message: "Pilih mode harga",
                    });
               }
          }
     });

export type CreateInvoiceValues = z.infer<typeof createInvoiceSchema>;

export const voidInvoiceSchema = z.object({
     reason: z.string().trim().min(5, "Alasan wajib diisi (minimal 5 karakter)").max(500, "Maksimal 500 karakter"),
});

export type VoidInvoiceValues = z.infer<typeof voidInvoiceSchema>;