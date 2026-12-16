import { z } from "zod";
import { isValidDateInput } from "@/lib/date-input";

const requiredDate = z
     .string()
     .trim()
     .min(1, "Tanggal wajib diisi")
     .refine((v) => v === "" || isValidDateInput(v), "Tanggal tidak valid");

export const assignmentSchema = z
     .object({
          bookingId: z.string().trim().min(1, "Booking wajib dipilih"),
          vehicleId: z.string().trim(),
          driverId: z.string().trim(),
          startDate: requiredDate,
          endDate: requiredDate,
          notes: z.string().trim().max(500, "Maksimal 500 karakter"),
     })
     .superRefine((v, ctx) => {
          if (v.vehicleId === "" && v.driverId === "") {
               ctx.addIssue({ code: "custom", path: ["vehicleId"], message: "Pilih kendaraan, driver, atau keduanya" });
          }
          if (isValidDateInput(v.startDate) && isValidDateInput(v.endDate) && v.endDate < v.startDate) {
               ctx.addIssue({
                    code: "custom",
                    path: ["endDate"],
                    message: "Tanggal selesai tidak boleh sebelum tanggal mulai",
               });
          }
     });

export type AssignmentValues = z.infer<typeof assignmentSchema>;