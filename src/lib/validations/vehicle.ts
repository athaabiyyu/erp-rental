import { z } from "zod";
import { isValidDateInput } from "@/lib/date-input";

export const VEHICLE_STATUSES = ["TERSEDIA", "DISEWA", "SERVIS", "NONAKTIF"] as const;
export type VehicleStatusValue = (typeof VEHICLE_STATUSES)[number];

export const VEHICLE_STATUS_LABEL: Record<VehicleStatusValue, string> = {
     TERSEDIA: "Tersedia",
     DISEWA: "Disewa",
     SERVIS: "Servis",
     NONAKTIF: "Nonaktif",
};

const dateField = z
     .string()
     .trim()
     .refine((v) => v === "" || isValidDateInput(v), "Tanggal tidak valid");

export const vehicleSchema = z.object({
     plate: z
          .string()
          .trim()
          .min(1, "Plat wajib diisi")
          .max(15, "Maksimal 15 karakter")
          .regex(/^[A-Za-z0-9 ]+$/, "Plat hanya boleh huruf, angka, dan spasi"),
     model: z.string().trim().min(1, "Model wajib diisi").max(120, "Maksimal 120 karakter"),
     year: z
          .string()
          .trim()
          .refine((v) => {
               if (v === "") return true;
               if (!/^\d{4}$/.test(v)) return false;
               const n = Number(v);
               return n >= 1980 && n <= new Date().getFullYear() + 1;
          }, "Tahun tidak valid (1980 sampai tahun depan)"),
     capacity: z
          .string()
          .trim()
          .refine(
               (v) => v === "" || (/^\d{1,3}$/.test(v) && Number(v) >= 1 && Number(v) <= 100),
               "Kapasitas harus 1 sampai 100 kursi",
          ),
     status: z.enum(VEHICLE_STATUSES),
     taxDueDate: dateField,
     stnkDueDate: dateField,
     kirDueDate: dateField,
     insuranceDueDate: dateField,
     notes: z.string().trim().max(1000, "Maksimal 1000 karakter"),
});

export type VehicleInput = z.infer<typeof vehicleSchema>;