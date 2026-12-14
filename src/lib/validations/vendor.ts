import { z } from "zod";

export const vendorTypes = ["HOTEL", "TRANSPORTASI", "WISATA"] as const;
export type VendorTypeValue = (typeof vendorTypes)[number];

export const vendorTypeLabels: Record<VendorTypeValue, string> = {
     HOTEL: "Hotel",
     TRANSPORTASI: "Transportasi",
     WISATA: "Wisata",
};

export const vendorSchema = z.object({
     name: z.string().trim().min(1, "Nama wajib diisi").max(120, "Maksimal 120 karakter"),
     type: z.enum(vendorTypes, { errorMap: () => ({ message: "Pilih tipe vendor" }) }),
     phone: z.string().trim().max(30, "Maksimal 30 karakter"),
     address: z.string().trim().max(500, "Maksimal 500 karakter"),
     notes: z.string().trim().max(1000, "Maksimal 1000 karakter"),
});

export type VendorInput = z.infer<typeof vendorSchema>;