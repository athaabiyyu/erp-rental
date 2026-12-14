"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { emptyToNull } from "@/lib/text";
import type { ActionResult } from "@/lib/action-result";
import { vendorSchema, type VendorInput } from "@/lib/validations/vendor";

const PATH = "/master-data/vendors";

export async function saveVendor(id: string | null, values: VendorInput): Promise<ActionResult> {
     await requireUser();

     const parsed = vendorSchema.safeParse(values);
     if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
     }

     const v = parsed.data;
     const data = {
          name: v.name,
          type: v.type,
          phone: emptyToNull(v.phone),
          address: emptyToNull(v.address),
          notes: emptyToNull(v.notes),
     };

     try {
          if (id) {
               await db.vendor.update({ where: { id }, data });
          } else {
               await db.vendor.create({ data });
          }
     } catch {
          return { ok: false, error: "Gagal menyimpan data. Coba lagi." };
     }

     revalidatePath(PATH);
     return { ok: true };
}

export async function setVendorActive(id: string, isActive: boolean): Promise<ActionResult> {
     await requireUser();

     try {
          await db.vendor.update({ where: { id }, data: { isActive } });
     } catch {
          return { ok: false, error: "Data tidak ditemukan." };
     }

     revalidatePath(PATH);
     return { ok: true };
}