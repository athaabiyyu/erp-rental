import { z } from "zod";
import { isValidDateInput } from "@/lib/date-input";
import { parseRupiahInput } from "@/lib/money";

const requiredDate = z
     .string()
     .trim()
     .min(1, "Tanggal wajib diisi")
     .refine((v) => v === "" || isValidDateInput(v), "Tanggal tidak valid");

export const serviceSchema = z
     .object({
          vehicleId: z.string().trim().min(1, "Kendaraan wajib dipilih"),
          serviceDate: requiredDate,
          description: z.string().trim().min(1, "Deskripsi wajib diisi").max(200, "Maksimal 200 karakter"),
          amount: z
               .string()
               .trim()
               .min(1, "Biaya wajib diisi (isi 0 bila garansi)")
               .refine((v) => {
                    const n = parseRupiahInput(v);
                    return n !== null && n >= BigInt(0);
               }, "Biaya tidak valid (angka saja, maksimal 15 digit)"),
          odometerKm: z
               .string()
               .trim()
               .refine((v) => v === "" || /^\d{1,7}$/.test(v), "Odometer harus angka (maksimal 7 digit)"),
          vendorId: z.string().trim(),
          nextServiceDate: z
               .string()
               .trim()
               .refine((v) => v === "" || isValidDateInput(v), "Tanggal tidak valid"),
          notes: z.string().trim().max(1000, "Maksimal 1000 karakter"),
     })
     .superRefine((v, ctx) => {
          if (
               v.nextServiceDate !== "" &&
               isValidDateInput(v.serviceDate) &&
               isValidDateInput(v.nextServiceDate) &&
               v.nextServiceDate < v.serviceDate
          ) {
               ctx.addIssue({
                    code: "custom",
                    path: ["nextServiceDate"],
                    message: "Servis berikutnya tidak boleh sebelum tanggal servis",
               });
          }
     });

export type ServiceValues = z.infer<typeof serviceSchema>;