"use server";

import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { writeAuditLog } from "@/lib/audit";
import { assertNotReconciled } from "@/features/finance/reconciliation-guards";
import type { ActionResult } from "@/lib/action-result";
import { emptyToNull } from "@/lib/text";
import { parseRupiahInput } from "@/lib/money";
import { parseDateInput } from "@/lib/date-input";
import { costSchema, markPaidSchema, type CostValues, type MarkPaidValues } from "@/lib/validations/cost";

class ActionError extends Error { }

type Refs = { vendorId: string | null; bankAccountId: string | null };

function toCostData(v: CostValues) {
     const amount = parseRupiahInput(v.amount);
     const costDate = parseDateInput(v.costDate);
     const dueDate = v.dueDate === "" ? null : parseDateInput(v.dueDate);
     if (amount === null || costDate === null) throw new ActionError("Data tidak valid.");
     const paid = v.status === "LUNAS";
     return {
          category: v.category,
          description: v.description,
          amount,
          costDate,
          dueDate,
          status: v.status,
          vendorId: emptyToNull(v.vendorId),
          paidDate: paid ? parseDateInput(v.paidDate) : null,
          bankAccountId: paid ? emptyToNull(v.bankAccountId) : null,
          notes: emptyToNull(v.notes),
     };
}

/** Vendor dan rekening harus ada dan aktif (kecuali tidak berubah dari data lama). */
async function assertRefs(tx: Prisma.TransactionClient, next: Refs, current?: Refs) {
     if (next.vendorId && next.vendorId !== current?.vendorId) {
          const vendor = await tx.vendor.findFirst({ where: { id: next.vendorId, isActive: true }, select: { id: true } });
          if (!vendor) throw new ActionError("Vendor tidak ditemukan atau sudah nonaktif.");
     }
     if (next.bankAccountId && next.bankAccountId !== current?.bankAccountId) {
          const bank = await tx.bankAccount.findFirst({
               where: { id: next.bankAccountId, isActive: true },
               select: { id: true },
          });
          if (!bank) throw new ActionError("Rekening tidak ditemukan atau sudah nonaktif.");
     }
}

function fail(e: unknown, label: string): ActionResult {
     if (e instanceof ActionError) return { ok: false, error: e.message };
     console.error(label, e);
     return { ok: false, error: "Terjadi kesalahan. Coba lagi." };
}

function refresh(bookingId: string) {
     revalidatePath("/costing");
     revalidatePath(`/costing/${bookingId}`);
}

export async function createCost(bookingId: string, input: CostValues): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };
     const parsed = costSchema.safeParse(input);
     if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };

     try {
          await db.$transaction(async (tx) => {
               const booking = await tx.booking.findFirst({ where: { id: bookingId, deletedAt: null }, select: { id: true } });
               if (!booking) throw new ActionError("Booking tidak ditemukan.");
               const data = toCostData(parsed.data);
               await assertRefs(tx, data);
               const created = await tx.costItem.create({ data: { ...data, bookingId } });
               await writeAuditLog(tx, { actor, action: "CREATE", entity: "CostItem", entityId: created.id, newValue: created });
          });
          refresh(bookingId);
          return { ok: true };
     } catch (e) {
          return fail(e, "createCost");
     }
}

export async function updateCost(id: string, input: CostValues): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };
     const parsed = costSchema.safeParse(input);
     if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };

     try {
          const bookingId = await db.$transaction(async (tx) => {
               const old = await tx.costItem.findFirst({ where: { id, deletedAt: null } });
               if (!old) throw new ActionError("Biaya tidak ditemukan.");
               try {
                    await assertNotReconciled(tx, "COST_ITEM", [id]);
               } catch (error) {
                    if (error instanceof Error) throw new ActionError(error.message);
                    throw error;
               }
               const data = toCostData(parsed.data);
               await assertRefs(tx, data, old);
               const updated = await tx.costItem.update({ where: { id }, data });
               await writeAuditLog(tx, {
                    actor,
                    action: "UPDATE",
                    entity: "CostItem",
                    entityId: id,
                    oldValue: old,
                    newValue: updated,
               });
               return old.bookingId;
          });
          refresh(bookingId);
          return { ok: true };
     } catch (e) {
          return fail(e, "updateCost");
     }
}

export async function deleteCost(id: string): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };

     try {
          const bookingId = await db.$transaction(async (tx) => {
               const old = await tx.costItem.findFirst({ where: { id, deletedAt: null } });
               if (!old) throw new ActionError("Biaya tidak ditemukan.");
               try {
                    await assertNotReconciled(tx, "COST_ITEM", [id]);
               } catch (error) {
                    if (error instanceof Error) throw new ActionError(error.message);
                    throw error;
               }
               const updated = await tx.costItem.update({ where: { id }, data: { deletedAt: new Date() } });
               await writeAuditLog(tx, {
                    actor,
                    action: "DELETE",
                    entity: "CostItem",
                    entityId: id,
                    oldValue: old,
                    newValue: updated,
               });
               return old.bookingId;
          });
          refresh(bookingId);
          return { ok: true };
     } catch (e) {
          return fail(e, "deleteCost");
     }
}

export async function markCostPaid(id: string, input: MarkPaidValues): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };
     const parsed = markPaidSchema.safeParse(input);
     if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };

     try {
          const bookingId = await db.$transaction(async (tx) => {
               const old = await tx.costItem.findFirst({ where: { id, deletedAt: null } });
               if (!old) throw new ActionError("Biaya tidak ditemukan.");
               try {
                    await assertNotReconciled(tx, "COST_ITEM", [id]);
               } catch (error) {
                    if (error instanceof Error) throw new ActionError(error.message);
                    throw error;
               }
               if (old.status !== "UTANG") throw new ActionError("Biaya ini sudah lunas.");
               const paidDate = parseDateInput(parsed.data.paidDate);
               if (paidDate === null) throw new ActionError("Tanggal bayar tidak valid.");
               const bankAccountId = emptyToNull(parsed.data.bankAccountId);
               await assertRefs(tx, { vendorId: null, bankAccountId });
               const updated = await tx.costItem.update({
                    where: { id },
                    data: { status: "LUNAS", paidDate, bankAccountId },
               });
               await writeAuditLog(tx, {
                    actor,
                    action: "MARK_PAID",
                    entity: "CostItem",
                    entityId: id,
                    oldValue: old,
                    newValue: updated,
               });
               return old.bookingId;
          });
          refresh(bookingId);
          return { ok: true };
     } catch (e) {
          return fail(e, "markCostPaid");
     }
}