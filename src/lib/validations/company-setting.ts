import { z } from "zod";

export const companySchema = z.object({
  name: z.string().trim().min(1, "Nama perusahaan wajib diisi").max(120, "Maksimal 120 karakter"),
  address: z.string().trim().max(500, "Maksimal 500 karakter"),
  phone: z.string().trim().max(60, "Maksimal 60 karakter"),
  email: z
    .string()
    .trim()
    .max(120, "Maksimal 120 karakter")
    .refine((v) => v === "" || z.string().email().safeParse(v).success, "Format email tidak valid"),
  instagram: z.string().trim().max(60, "Maksimal 60 karakter"),
  website: z.string().trim().max(120, "Maksimal 120 karakter"),
  invoiceMakerName: z.string().trim().max(120, "Maksimal 120 karakter"),
  invoiceMakerTitle: z.string().trim().max(120, "Maksimal 120 karakter"),
});

export type CompanyInput = z.infer<typeof companySchema>;