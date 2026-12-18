import { z } from "zod";
import { isValidDateInput } from "../date-input";
import { parseRupiahInput } from "../money";

export const COST_CATEGORIES = [
     "BBM",
     "TOL",
     "PARKIR",
     "DRIVER",
     "PENGINAPAN",
     "MAKAN",
     "TIKET_AKTIVITAS",
     "VENDOR",
     "LAINNYA",
] as const;
export type CostCategoryValue = (typeof COST_CATEGORIES)[number];

export const COST_CATEGORY_LABEL: Record<CostCategoryValue, string> = {
     BBM: "BBM",
     TOL: "Tol",
     PARKIR: "Parkir",
     DRIVER: "Driver",
     PENGINAPAN: "Penginapan",
     MAKAN: "Makan",
     TIKET_AKTIVITAS: "Tiket & Aktivitas",
     VENDOR: "Vendor Pihak Ketiga",
     LAINNYA: "Lainnya",
};

export const COST_STATUSES = ["LUNAS", "UTANG"] as const;
export type CostStatusValue = (typeof COST_STATUSES)[number];

export const COST_STATUS_LABEL: Record<CostStatusValue, string> = {
     LUNAS: "Lunas",
     UTANG: "Utang",
};

const requiredDate = z
     .string()
     .trim()
     .min(1, "Tanggal wajib diisi")
     .refine((v) => v === "" || isValidDateInput(v), "Tanggal tidak valid");

export const costSchema = z
     .object({
          category: z.enum(COST_CATEGORIES),
          description: z.string().trim().min(1, "Deskripsi wajib diisi").max(200, "Maksimal 200 karakter"),
          amount: z
               .string()
               .trim()
               .min(1, "Jumlah wajib diisi")
               .refine((v) => {
                    const n = parseRupiahInput(v);
                    return n !== null && n > BigInt(0);
               }, "Jumlah tidak valid (harus lebih dari 0, maksimal 15 digit)"),
          costDate: requiredDate,
          dueDate: z.string().trim(),
          status: z.enum(COST_STATUSES),
          vendorId: z.string().trim(),
          paidDate: z.string().trim(),
          bankAccountId: z.string().trim(),
          notes: z.string().trim().max(1000, "Maksimal 1000 karakter"),
     })
     .superRefine((v, ctx) => {
          if (v.status === "UTANG" && v.vendorId === "") {
               ctx.addIssue({ code: "custom", path: ["vendorId"], message: "Vendor wajib dipilih untuk biaya berstatus utang" });
          }
          if (v.status === "UTANG" && !isValidDateInput(v.dueDate)) {
               ctx.addIssue({ code: "custom", path: ["dueDate"], message: "Tanggal jatuh tempo wajib diisi untuk biaya berstatus utang" });
          }
          if (v.dueDate !== "" && !isValidDateInput(v.dueDate)) {
               ctx.addIssue({ code: "custom", path: ["dueDate"], message: "Tanggal jatuh tempo tidak valid" });
          }
          if (v.status === "LUNAS" && !isValidDateInput(v.paidDate)) {
               ctx.addIssue({ code: "custom", path: ["paidDate"], message: "Tanggal bayar wajib diisi untuk biaya lunas" });
          }
     });

export type CostValues = z.infer<typeof costSchema>;

export const markPaidSchema = z.object({
     paidDate: requiredDate,
     bankAccountId: z.string().trim(),
});

export type MarkPaidValues = z.infer<typeof markPaidSchema>;