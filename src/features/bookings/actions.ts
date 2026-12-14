"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { emptyToNull } from "@/lib/text";
import { parseDateInput } from "@/lib/date-input";
import { writeAuditLog } from "@/lib/audit";
import { nextDocumentNumber } from "@/lib/document-sequence";
import type { ActionResult } from "@/lib/action-result";
import { bookingSchema, type BookingInput } from "@/lib/validations/booking";

const PATH = "/bookings";

export async function saveBooking(id: string | null, values: BookingInput): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };

     const parsed = bookingSchema.safeParse(values);
     if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
     }
     const v = parsed.data;

     const startDate = parseDateInput(v.startDate);
     const endDate = parseDateInput(v.endDate);
     if (!startDate || !endDate) return { ok: false, error: "Tanggal tidak valid." };

     const before = id ? await db.booking.findFirst({ where: { id, deletedAt: null } }) : null;
     if (id && !before) return { ok: false, error: "Booking tidak ditemukan." };

     const customer = await db.customer.findUnique({ where: { id: v.customerId } });
     if (!customer || (!customer.isActive && customer.id !== before?.customerId)) {
          return { ok: false, error: "Customer tidak ditemukan atau sudah nonaktif." };
     }

     const data = {
          customerId: v.customerId,
          serviceType: v.serviceType,
          startDate,
          endDate,
          destination: v.destination,
          status: v.status,
          notes: emptyToNull(v.notes),
     };

     try {
          await db.$transaction(async (tx) => {
               if (before) {
                    const after = await tx.booking.update({ where: { id: before.id }, data });
                    await writeAuditLog(tx, {
                         actor,
                         action: "UPDATE",
                         entity: "Booking",
                         entityId: after.id,
                         oldValue: before,
                         newValue: after,
                    });
               } else {
                    const code = await nextDocumentNumber(tx, "BKG");
                    const created = await tx.booking.create({ data: { ...data, code } });
                    await writeAuditLog(tx, {
                         actor,
                         action: "CREATE",
                         entity: "Booking",
                         entityId: created.id,
                         newValue: created,
                    });
               }
          });
     } catch {
          return { ok: false, error: "Gagal menyimpan data. Coba lagi." };
     }

     revalidatePath(PATH);
     return { ok: true };
}

/** Soft delete: hanya mengisi deletedAt. Data tidak pernah dihapus permanen. */
export async function deleteBooking(id: string): Promise<ActionResult> {
     const user = await requireUser();

     const before = await db.booking.findFirst({ where: { id, deletedAt: null } });
     if (!before) return { ok: false, error: "Booking tidak ditemukan." };

     try {
          await db.$transaction(async (tx) => {
               const after = await tx.booking.update({ where: { id }, data: { deletedAt: new Date() } });
               await writeAuditLog(tx, {
                    actor: { id: user.id, name: user.name ?? undefined },
                    action: "DELETE",
                    entity: "Booking",
                    entityId: id,
                    oldValue: before,
                    newValue: after,
               });
          });
     } catch {
          return { ok: false, error: "Gagal menghapus booking. Coba lagi." };
     }

     revalidatePath(PATH);
     return { ok: true };
}