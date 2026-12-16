"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { writeAuditLog } from "@/lib/audit";
import type { ActionResult } from "@/lib/action-result";
import { emptyToNull } from "@/lib/text";
import { dateToInputValue, parseDateInput } from "@/lib/date-input";
import { dmy, findConflicts } from "@/lib/schedule-calc";
import { assignmentSchema, type AssignmentValues } from "@/lib/validations/assignment";

class ActionError extends Error { }

function toData(v: AssignmentValues) {
     const startDate = parseDateInput(v.startDate);
     const endDate = parseDateInput(v.endDate);
     if (!startDate || !endDate) throw new ActionError("Tanggal tidak valid.");
     return {
          vehicleId: emptyToNull(v.vehicleId),
          driverId: emptyToNull(v.driverId),
          startDate,
          endDate,
          notes: emptyToNull(v.notes),
     };
}

type Data = ReturnType<typeof toData>;
type Current = { vehicleId: string | null; driverId: string | null };

/** Semua pengecekan di dalam transaksi: booking, rentang tanggal, kendaraan, driver, bentrok. */
async function checkAssignment(
     tx: Prisma.TransactionClient,
     bookingId: string,
     data: Data,
     excludeId?: string,
     current?: Current,
) {
     const booking = await tx.booking.findFirst({
          where: { id: bookingId, deletedAt: null },
          select: { status: true, startDate: true, endDate: true },
     });
     if (!booking) throw new ActionError("Booking tidak ditemukan.");
     if (booking.status === "DIBATALKAN") {
          throw new ActionError("Booking sudah dibatalkan, penugasan tidak bisa ditambah atau diubah.");
     }

     const start = dateToInputValue(data.startDate);
     const end = dateToInputValue(data.endDate);
     const bookingStart = dateToInputValue(booking.startDate);
     const bookingEnd = dateToInputValue(booking.endDate);
     if (start < bookingStart || end > bookingEnd) {
          throw new ActionError(
               `Tanggal penugasan harus di dalam tanggal booking (${dmy(bookingStart)} - ${dmy(bookingEnd)}).`,
          );
     }

     if (data.vehicleId && data.vehicleId !== current?.vehicleId) {
          const vehicle = await tx.vehicle.findFirst({
               where: { id: data.vehicleId, status: { notIn: ["SERVIS", "NONAKTIF"] } },
               select: { id: true },
          });
          if (!vehicle) throw new ActionError("Kendaraan tidak ditemukan, sedang servis, atau nonaktif.");
     }
     if (data.driverId && data.driverId !== current?.driverId) {
          const driver = await tx.driver.findFirst({ where: { id: data.driverId, isActive: true }, select: { id: true } });
          if (!driver) throw new ActionError("Driver tidak ditemukan atau sudah nonaktif.");
     }

     const or: Prisma.VehicleAssignmentWhereInput[] = [];
     if (data.vehicleId) or.push({ vehicleId: data.vehicleId });
     if (data.driverId) or.push({ driverId: data.driverId });

     const rows = await tx.vehicleAssignment.findMany({
          where: {
               deletedAt: null,
               ...(excludeId ? { id: { not: excludeId } } : {}),
               booking: { deletedAt: null, status: { not: "DIBATALKAN" } },
               startDate: { lte: data.endDate },
               endDate: { gte: data.startDate },
               OR: or,
          },
          select: {
               id: true,
               vehicleId: true,
               driverId: true,
               startDate: true,
               endDate: true,
               booking: { select: { code: true } },
          },
     });

     const conflicts = findConflicts(
          { id: excludeId, vehicleId: data.vehicleId, driverId: data.driverId, start, end },
          rows.map((r) => ({
               id: r.id,
               vehicleId: r.vehicleId,
               driverId: r.driverId,
               start: dateToInputValue(r.startDate),
               end: dateToInputValue(r.endDate),
               bookingCode: r.booking.code,
          })),
     );
     if (conflicts.length > 0) {
          const text = conflicts
               .map(
                    (c) =>
                         `${c.kind === "VEHICLE" ? "Kendaraan" : "Driver"} sudah ditugaskan di booking ${c.bookingCode} (${dmy(c.start)} - ${dmy(c.end)}).`,
               )
               .join(" ");
          throw new ActionError(text);
     }
}

function fail(e: unknown, label: string): ActionResult {
     if (e instanceof ActionError) return { ok: false, error: e.message };
     console.error(label, e);
     return { ok: false, error: "Terjadi kesalahan. Coba lagi." };
}

export async function createAssignment(input: AssignmentValues): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };
     const parsed = assignmentSchema.safeParse(input);
     if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };

     try {
          await db.$transaction(async (tx) => {
               const data = toData(parsed.data);
               await checkAssignment(tx, parsed.data.bookingId, data);
               const created = await tx.vehicleAssignment.create({ data: { ...data, bookingId: parsed.data.bookingId } });
               await writeAuditLog(tx, {
                    actor,
                    action: "CREATE",
                    entity: "VehicleAssignment",
                    entityId: created.id,
                    newValue: created,
               });
          });
          revalidatePath("/fleet");
          return { ok: true };
     } catch (e) {
          return fail(e, "createAssignment");
     }
}

export async function updateAssignment(id: string, input: AssignmentValues): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };
     const parsed = assignmentSchema.safeParse(input);
     if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };

     try {
          await db.$transaction(async (tx) => {
               const old = await tx.vehicleAssignment.findFirst({ where: { id, deletedAt: null } });
               if (!old) throw new ActionError("Penugasan tidak ditemukan.");
               const data = toData(parsed.data);
               // Booking tidak bisa diganti saat mengubah: selalu memakai booking asli.
               await checkAssignment(tx, old.bookingId, data, id, { vehicleId: old.vehicleId, driverId: old.driverId });
               const updated = await tx.vehicleAssignment.update({ where: { id }, data });
               await writeAuditLog(tx, {
                    actor,
                    action: "UPDATE",
                    entity: "VehicleAssignment",
                    entityId: id,
                    oldValue: old,
                    newValue: updated,
               });
          });
          revalidatePath("/fleet");
          return { ok: true };
     } catch (e) {
          return fail(e, "updateAssignment");
     }
}

export async function deleteAssignment(id: string): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };

     try {
          await db.$transaction(async (tx) => {
               const old = await tx.vehicleAssignment.findFirst({ where: { id, deletedAt: null } });
               if (!old) throw new ActionError("Penugasan tidak ditemukan.");
               const updated = await tx.vehicleAssignment.update({ where: { id }, data: { deletedAt: new Date() } });
               await writeAuditLog(tx, {
                    actor,
                    action: "DELETE",
                    entity: "VehicleAssignment",
                    entityId: id,
                    oldValue: old,
                    newValue: updated,
               });
          });
          revalidatePath("/fleet");
          return { ok: true };
     } catch (e) {
          return fail(e, "deleteAssignment");
     }
}