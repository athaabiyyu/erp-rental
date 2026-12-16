"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { writeAuditLog } from "@/lib/audit";
import type { ActionResult } from "@/lib/action-result";
import { emptyToNull } from "@/lib/text";
import { parseRupiahInput } from "@/lib/money";
import { parseDateInput } from "@/lib/date-input";
import { serviceSchema, type ServiceValues } from "@/lib/validations/service";

class ActionError extends Error { }

function toData(v: ServiceValues) {
     const amount = parseRupiahInput(v.amount);
     const serviceDate = parseDateInput(v.serviceDate);
     if (amount === null || serviceDate === null) throw new ActionError("Data tidak valid.");
     return {
          vehicleId: v.vehicleId,
          serviceDate,
          description: v.description,
          amount,
          odometerKm: v.odometerKm === "" ? null : Number(v.odometerKm),
          vendorId: emptyToNull(v.vendorId),
          nextServiceDate: v.nextServiceDate === "" ? null : parseDateInput(v.nextServiceDate),
          notes: emptyToNull(v.notes),
     };
}

type Data = ReturnType<typeof toData>;
type Current = { vehicleId: string; vendorId: string | null };

/** Kendaraan harus ada, vendor harus aktif (kecuali tidak berubah dari data lama). */
async function assertRefs(tx: Prisma.TransactionClient, data: Data, current?: Current) {
     if (data.vehicleId !== current?.vehicleId) {
          const vehicle = await tx.vehicle.findFirst({ where: { id: data.vehicleId }, select: { id: true } });
          if (!vehicle) throw new ActionError("Kendaraan tidak ditemukan.");
     }
     if (data.vendorId && data.vendorId !== current?.vendorId) {
          const vendor = await tx.vendor.findFirst({ where: { id: data.vendorId, isActive: true }, select: { id: true } });
          if (!vendor) throw new ActionError("Bengkel tidak ditemukan atau sudah nonaktif.");
     }
}

function fail(e: unknown, label: string): ActionResult {
     if (e instanceof ActionError) return { ok: false, error: e.message };
     console.error(label, e);
     return { ok: false, error: "Terjadi kesalahan. Coba lagi." };
}

export async function createService(input: ServiceValues): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };
     const parsed = serviceSchema.safeParse(input);
     if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };

     try {
          await db.$transaction(async (tx) => {
               const data = toData(parsed.data);
               await assertRefs(tx, data);
               const created = await tx.serviceRecord.create({ data });
               await writeAuditLog(tx, {
                    actor,
                    action: "CREATE",
                    entity: "ServiceRecord",
                    entityId: created.id,
                    newValue: created,
               });
          });
          revalidatePath("/fleet");
          return { ok: true };
     } catch (e) {
          return fail(e, "createService");
     }
}

export async function updateService(id: string, input: ServiceValues): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };
     const parsed = serviceSchema.safeParse(input);
     if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };

     try {
          await db.$transaction(async (tx) => {
               const old = await tx.serviceRecord.findFirst({ where: { id, deletedAt: null } });
               if (!old) throw new ActionError("Catatan servis tidak ditemukan.");
               const data = toData(parsed.data);
               await assertRefs(tx, data, { vehicleId: old.vehicleId, vendorId: old.vendorId });
               const updated = await tx.serviceRecord.update({ where: { id }, data });
               await writeAuditLog(tx, {
                    actor,
                    action: "UPDATE",
                    entity: "ServiceRecord",
                    entityId: id,
                    oldValue: old,
                    newValue: updated,
               });
          });
          revalidatePath("/fleet");
          return { ok: true };
     } catch (e) {
          return fail(e, "updateService");
     }
}

export async function deleteService(id: string): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };

     try {
          await db.$transaction(async (tx) => {
               const old = await tx.serviceRecord.findFirst({ where: { id, deletedAt: null } });
               if (!old) throw new ActionError("Catatan servis tidak ditemukan.");
               const updated = await tx.serviceRecord.update({ where: { id }, data: { deletedAt: new Date() } });
               await writeAuditLog(tx, {
                    actor,
                    action: "DELETE",
                    entity: "ServiceRecord",
                    entityId: id,
                    oldValue: old,
                    newValue: updated,
               });
          });
          revalidatePath("/fleet");
          return { ok: true };
     } catch (e) {
          return fail(e, "deleteService");
     }
}