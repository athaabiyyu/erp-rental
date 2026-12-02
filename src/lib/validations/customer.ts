import { z } from "zod";

// Skema yang sama dipakai di form (client) dan server action.
export const customerSchema = z.object({
     name: z.string().trim().min(1, "Nama wajib diisi").max(120, "Maksimal 120 karakter"),
     contactPerson: z.string().trim().max(120, "Maksimal 120 karakter"),
     phone: z.string().trim().max(30, "Maksimal 30 karakter"),
     email: z
          .string()
          .trim()
          .max(120, "Maksimal 120 karakter")
          .refine((v) => v === "" || z.string().email().safeParse(v).success, "Format email tidak valid"),
     address: z.string().trim().max(500, "Maksimal 500 karakter"),
     notes: z.string().trim().max(1000, "Maksimal 1000 karakter"),
});

export type CustomerInput = z.infer<typeof customerSchema>;