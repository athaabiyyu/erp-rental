import { z } from "zod";

export const driverSchema = z.object({
     name: z.string().trim().min(1, "Nama wajib diisi").max(120, "Maksimal 120 karakter"),
     phone: z.string().trim().max(30, "Maksimal 30 karakter"),
     simNumber: z.string().trim().max(30, "Maksimal 30 karakter"),
     notes: z.string().trim().max(1000, "Maksimal 1000 karakter"),
});

export type DriverInput = z.infer<typeof driverSchema>;