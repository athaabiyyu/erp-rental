"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { emptyToNull } from "@/lib/text";
import { parseDateInput } from "@/lib/date-input";
import { normalizePlate } from "@/lib/plate";
import type { ActionResult } from "@/lib/action-result";
import { vehicleSchema, type VehicleInput } from "@/lib/validations/vehicle";

const PATH = "/master-data/vehicles";

export async function saveVehicle(id: string | null, values: VehicleInput): Promise<ActionResult> {
     await requireUser();

     const parsed = vehicleSchema.safeParse(values);
     if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
     }

     const v = parsed.data;
     const data = {
          plate: normalizePlate(v.plate),
          model: v.model,
          year: v.year === "" ? null : Number.parseInt(v.year, 10),
          capacity: v.capacity === "" ? null : Number.parseInt(v.capacity, 10),
          status: v.status,
          taxDueDate: parseDateInput(v.taxDueDate),
          stnkDueDate: parseDateInput(v.stnkDueDate),
          kirDueDate: parseDateInput(v.kirDueDate),
          insuranceDueDate: parseDateInput(v.insuranceDueDate),
          notes: emptyToNull(v.notes),
     };

     try {
          if (id) {
               await db.vehicle.update({ where: { id }, data });
          } else {
               await db.vehicle.create({ data });
          }
     } catch (error) {
          if (error instanceof Prisma.PrismaClientKnownRequestError) {
               if (error.code === "P2002") return { ok: false, error: "Plat sudah terdaftar." };
               if (error.code === "P2025") return { ok: false, error: "Data tidak ditemukan." };
          }
          return { ok: false, error: "Gagal menyimpan data. Coba lagi." };
     }

     revalidatePath(PATH);
     return { ok: true };
}

/**
 * Dipakai oleh ToggleActiveButton. Nonaktif = status NONAKTIF.
 * Diaktifkan kembali selalu menjadi TERSEDIA.
 */
export async function setVehicleActive(id: string, isActive: boolean): Promise<ActionResult> {
     await requireUser();

     try {
          const result = await db.vehicle.updateMany({
               where: isActive ? { id, status: "NONAKTIF" } : { id },
               data: { status: isActive ? "TERSEDIA" : "NONAKTIF" },
          });
          if (result.count === 0) return { ok: false, error: "Data tidak ditemukan." };
     } catch {
          return { ok: false, error: "Gagal mengubah status. Coba lagi." };
     }

     revalidatePath(PATH);
     return { ok: true };
}