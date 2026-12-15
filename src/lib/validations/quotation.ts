import { z } from "zod";
import { isValidDateInput } from "@/lib/date-input";
import { isValidRupiahInput, parseRupiahInput } from "@/lib/money";
import {
     MAX_QUOTATION_TOTAL,
     itemAmount,
     quotationSubtotal,
     type CalcItem,
} from "@/lib/quotation-calc";

export const QUOTATION_STATUSES = [
     "DRAF",
     "TERKIRIM",
     "DISETUJUI",
     "DITOLAK",
     "KEDALUWARSA",
] as const;
export type QuotationStatusValue = (typeof QUOTATION_STATUSES)[number];

export const QUOTATION_STATUS_LABEL: Record<QuotationStatusValue, string> = {
     DRAF: "Draf",
     TERKIRIM: "Terkirim",
     DISETUJUI: "Disetujui",
     DITOLAK: "Ditolak",
     KEDALUWARSA: "Kedaluwarsa",
};

const requiredDate = z
     .string()
     .min(1, "Tanggal wajib diisi")
     .refine((v) => isValidDateInput(v), "Tanggal tidak valid");

const optionalDate = z
     .string()
     .refine((v) => v === "" || isValidDateInput(v), "Tanggal tidak valid");

const itemSchema = z.object({
     description: z.string().trim().min(1, "Deskripsi wajib diisi").max(200, "Maksimal 200 karakter"),
     qty: z
          .string()
          .trim()
          .regex(/^\d+$/, "Qty harus angka bulat")
          .refine((v) => Number(v) >= 1 && Number(v) <= 9999, "Qty antara 1 dan 9999"),
     unitPrice: z
          .string()
          .trim()
          .min(1, "Harga wajib diisi")
          .refine((v) => isValidRupiahInput(v), "Harga tidak valid"),
});

const groupSchema = z.object({
     periodStart: optionalDate,
     periodEnd: optionalDate,
     serviceName: z.string().trim().min(1, "Nama layanan wajib diisi").max(150, "Maksimal 150 karakter"),
     route: z.string().trim().max(200, "Maksimal 200 karakter"),
     items: z.array(itemSchema).min(1, "Minimal satu baris rincian").max(30, "Maksimal 30 baris"),
});

export type QuotationFormItem = z.infer<typeof itemSchema>;

export function formItemToCalc(item: { qty: string; unitPrice: string }): CalcItem {
     const qtyNumber = /^\d+$/.test(item.qty.trim()) ? Number(item.qty) : 0;
     const qty = qtyNumber >= 1 && qtyNumber <= 9999 ? qtyNumber : 0;
     return { qty, unitPrice: parseRupiahInput(item.unitPrice) ?? BigInt(0) };
}

export function formItemAmount(item: { qty: string; unitPrice: string }): bigint {
     return itemAmount(formItemToCalc(item));
}

type SummaryInput = {
     groups: { items: { qty: string; unitPrice: string }[] }[];
     discount: string;
};

/** Ringkasan angka dari nilai form (nilai tidak valid dianggap 0). */
export function summarizeForm(values: SummaryInput) {
     const subtotal = quotationSubtotal(
          values.groups.map((g) => ({ items: g.items.map(formItemToCalc) })),
     );
     const discount = values.discount.trim() === "" ? BigInt(0) : (parseRupiahInput(values.discount) ?? BigInt(0));
     return { subtotal, discount, total: subtotal - discount };
}

export const quotationSchema = z
     .object({
          bookingId: z.string().min(1, "Pilih booking"),
          quotationDate: requiredDate,
          validUntil: requiredDate,
          discount: z
               .string()
               .trim()
               .refine((v) => v === "" || isValidRupiahInput(v), "Diskon tidak valid"),
          notes: z.string().trim().max(1000, "Maksimal 1000 karakter"),
          groups: z.array(groupSchema).min(1, "Minimal satu kelompok item").max(20, "Maksimal 20 kelompok"),
     })
     .superRefine((v, ctx) => {
          if (v.validUntil < v.quotationDate) {
               ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["validUntil"],
                    message: "Masa berlaku tidak boleh sebelum tanggal quotation",
               });
          }

          v.groups.forEach((g, gi) => {
               if (g.periodStart && g.periodEnd && g.periodEnd < g.periodStart) {
                    ctx.addIssue({
                         code: z.ZodIssueCode.custom,
                         path: ["groups", gi, "periodEnd"],
                         message: "Periode akhir tidak boleh sebelum periode awal",
                    });
               }
          });

          const { subtotal, discount } = summarizeForm(v);
          if (subtotal > MAX_QUOTATION_TOTAL) {
               ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["groups"],
                    message: "Total terlalu besar",
               });
          } else if (discount > subtotal) {
               ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["discount"],
                    message: "Diskon tidak boleh melebihi subtotal",
               });
          }
     });

export type QuotationFormValues = z.infer<typeof quotationSchema>;