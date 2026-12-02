"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { emptyToNull } from "@/lib/text";
import type { ActionResult } from "@/lib/action-result";
import { customerSchema, type CustomerInput } from "@/lib/validations/customer";

const PATH = "/master-data/customers";

export async function saveCustomer(id: string | null, values: CustomerInput): Promise<ActionResult> {
     await requireUser();

     const parsed = customerSchema.safeParse(values);
     if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
     }

     const v = parsed.data;
     const data = {
          name: v.name,
          contactPerson: emptyToNull(v.contactPerson),
          phone: emptyToNull(v.phone),
          email: emptyToNull(v.email),
          address: emptyToNull(v.address),
          notes: emptyToNull(v.notes),
     };

     try {
          if (id) {
               await db.customer.update({ where: { id }, data });
          } else {
               await db.customer.create({ data });
          }
     } catch {
          return { ok: false, error: "Gagal menyimpan data. Coba lagi." };
     }

     revalidatePath(PATH);
     return { ok: true };
}

export async function setCustomerActive(id: string, isActive: boolean): Promise<ActionResult> {
     await requireUser();

     try {
          await db.customer.update({ where: { id }, data: { isActive } });
     } catch {
          return { ok: false, error: "Data tidak ditemukan." };
     }

     revalidatePath(PATH);
     return { ok: true };
}