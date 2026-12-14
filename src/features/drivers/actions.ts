"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { emptyToNull } from "@/lib/text";
import type { ActionResult } from "@/lib/action-result";
import { driverSchema, type DriverInput } from "@/lib/validations/driver";

const PATH = "/master-data/drivers";

export async function saveDriver(id: string | null, values: DriverInput): Promise<ActionResult> {
     await requireUser();

     const parsed = driverSchema.safeParse(values);
     if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
     }

     const v = parsed.data;
     const data = {
          name: v.name,
          phone: emptyToNull(v.phone),
          simNumber: emptyToNull(v.simNumber),
          notes: emptyToNull(v.notes),
     };

     try {
          if (id) {
               await db.driver.update({ where: { id }, data });
          } else {
               await db.driver.create({ data });
          }
     } catch {
          return { ok: false, error: "Gagal menyimpan data. Coba lagi." };
     }

     revalidatePath(PATH);
     return { ok: true };
}

export async function setDriverActive(id: string, isActive: boolean): Promise<ActionResult> {
     await requireUser();

     try {
          await db.driver.update({ where: { id }, data: { isActive } });
     } catch {
          return { ok: false, error: "Data tidak ditemukan." };
     }

     revalidatePath(PATH);
     return { ok: true };
}