import { z } from "zod";
import { isValidDateInput } from "../date-input";

export const STANDARD_SERVICE_TYPES = ["RENTAL", "TRAVEL", "TOUR"] as const;
export const SERVICE_TYPES = [...STANDARD_SERVICE_TYPES, "OTHER"] as const;
export type ServiceTypeValue = (typeof SERVICE_TYPES)[number];
export type StandardServiceTypeValue = (typeof STANDARD_SERVICE_TYPES)[number];

export const SERVICE_TYPE_LABEL: Record<ServiceTypeValue, string> = {
     RENTAL: "Sewa Mobil",
     TRAVEL: "Travel",
     TOUR: "Tour",
     OTHER: "Layanan lain",
};

export const BOOKING_STATUSES = ["BARU", "DIKONFIRMASI", "BERJALAN", "SELESAI", "DIBATALKAN"] as const;
export type BookingStatusValue = (typeof BOOKING_STATUSES)[number];

export const BOOKING_STATUS_LABEL: Record<BookingStatusValue, string> = {
     BARU: "Baru",
     DIKONFIRMASI: "Dikonfirmasi",
     BERJALAN: "Berjalan",
     SELESAI: "Selesai",
     DIBATALKAN: "Dibatalkan",
};

const requiredDate = z
     .string()
     .trim()
     .min(1, "Tanggal wajib diisi")
     .refine((v) => v === "" || isValidDateInput(v), "Tanggal tidak valid");

export const bookingSchema = z
     .object({
          customerName: z.string().trim().min(1, "Customer wajib diisi").max(120, "Maksimal 120 karakter"),
          serviceType: z.enum(SERVICE_TYPES),
          serviceName: z.string().trim().min(1, "Nama layanan wajib diisi").max(120, "Maksimal 120 karakter"),
          startDate: requiredDate,
          endDate: requiredDate,
          destination: z.string().trim().min(1, "Tujuan wajib diisi").max(200, "Maksimal 200 karakter"),
          status: z.enum(BOOKING_STATUSES),
          notes: z.string().trim().max(1000, "Maksimal 1000 karakter"),
     })
     .superRefine((v, ctx) => {
          if (isValidDateInput(v.startDate) && isValidDateInput(v.endDate) && v.endDate < v.startDate) {
               ctx.addIssue({
                    code: "custom",
                    path: ["endDate"],
                    message: "Tanggal selesai tidak boleh sebelum tanggal mulai",
               });
          }
     });

export type BookingInput = z.infer<typeof bookingSchema>;