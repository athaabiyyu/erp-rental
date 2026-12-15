"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import type { ActionResult } from "@/lib/action-result";
import { emptyToNull } from "@/lib/text";
import { writeAuditLog } from "@/lib/audit";
import { nextDocumentNumber } from "@/lib/document-sequence";
import { dateToInputValue, parseDateInput } from "@/lib/date-input";
import { parseRupiahInput } from "@/lib/money";
import {
     QUOTATION_STATUSES,
     quotationSchema,
     type QuotationFormValues,
} from "@/lib/validations/quotation";
import { quotationFullInclude, type QuotationFull } from "./queries";

class ActionError extends Error { }

function toSnapshot(q: QuotationFull) {
     return {
          code: q.code,
          bookingId: q.bookingId,
          status: q.status,
          quotationDate: dateToInputValue(q.quotationDate),
          validUntil: dateToInputValue(q.validUntil),
          discount: q.discount,
          notes: q.notes,
          groups: q.groups.map((g) => ({
               periodStart: dateToInputValue(g.periodStart),
               periodEnd: dateToInputValue(g.periodEnd),
               serviceName: g.serviceName,
               route: g.route,
               items: g.items.map((i) => ({
                    description: i.description,
                    qty: i.qty,
                    unitPrice: i.unitPrice,
               })),
          })),
     };
}

function buildGroupsData(
     groups: QuotationFormValues["groups"],
): Prisma.QuotationGroupCreateWithoutQuotationInput[] {
     return groups.map((g, gi) => ({
          periodStart: parseDateInput(g.periodStart),
          periodEnd: parseDateInput(g.periodEnd),
          serviceName: g.serviceName,
          route: emptyToNull(g.route),
          sortOrder: gi,
          items: {
               create: g.items.map((it, ii) => ({
                    description: it.description,
                    qty: Number(it.qty),
                    unitPrice: parseRupiahInput(it.unitPrice) ?? BigInt(0),
                    sortOrder: ii,
               })),
          },
     }));
}

/** id = null untuk quotation baru, id terisi untuk mengubah isi (hanya status DRAF). */
export async function saveQuotation(id: string | null, input: unknown): Promise<ActionResult> {
     const user = await requireUser();

     const parsed = quotationSchema.safeParse(input);
     if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
     }
     const v = parsed.data;

     const quotationDate = parseDateInput(v.quotationDate);
     const validUntil = parseDateInput(v.validUntil);
     const discount = parseRupiahInput(v.discount === "" ? "0" : v.discount);
     if (!quotationDate || !validUntil || discount === null) {
          return { ok: false, error: "Tanggal atau diskon tidak valid." };
     }

     const booking = await db.booking.findFirst({
          where: { id: v.bookingId, deletedAt: null },
          select: { id: true },
     });
     if (!booking) return { ok: false, error: "Booking tidak ditemukan." };

     const actor = { id: user.id, name: user.name ?? undefined };

     try {
          if (id === null) {
               await db.$transaction(async (tx) => {
                    const code = await nextDocumentNumber(tx, "QUO");
                    const created = await tx.quotation.create({
                         data: {
                              code,
                              bookingId: v.bookingId,
                              quotationDate,
                              validUntil,
                              discount,
                              notes: emptyToNull(v.notes),
                              groups: { create: buildGroupsData(v.groups) },
                         },
                         include: quotationFullInclude,
                    });
                    await writeAuditLog(tx, {
                         actor,
                         action: "CREATE",
                         entity: "Quotation",
                         entityId: created.id,
                         newValue: toSnapshot(created),
                    });
               });
          } else {
               await db.$transaction(async (tx) => {
                    const existing = await tx.quotation.findFirst({
                         where: { id, deletedAt: null },
                         include: quotationFullInclude,
                    });
                    if (!existing) throw new ActionError("Quotation tidak ditemukan.");
                    if (existing.status !== "DRAF") {
                         throw new ActionError("Hanya quotation berstatus Draf yang bisa diubah isinya.");
                    }

                    await tx.quotationGroup.deleteMany({ where: { quotationId: id } });
                    const updated = await tx.quotation.update({
                         where: { id },
                         data: {
                              bookingId: v.bookingId,
                              quotationDate,
                              validUntil,
                              discount,
                              notes: emptyToNull(v.notes),
                              groups: { create: buildGroupsData(v.groups) },
                         },
                         include: quotationFullInclude,
                    });
                    await writeAuditLog(tx, {
                         actor,
                         action: "UPDATE",
                         entity: "Quotation",
                         entityId: id,
                         oldValue: toSnapshot(existing),
                         newValue: toSnapshot(updated),
                    });
               });
          }
     } catch (e) {
          if (e instanceof ActionError) return { ok: false, error: e.message };
          console.error("saveQuotation gagal:", e);
          return { ok: false, error: "Gagal menyimpan quotation. Coba lagi." };
     }

     revalidatePath("/invoices/quotations");
     return { ok: true };
}

export async function changeQuotationStatus(id: string, status: string): Promise<ActionResult> {
     const user = await requireUser();

     const nextStatus = QUOTATION_STATUSES.find((s) => s === status);
     if (!nextStatus) return { ok: false, error: "Status tidak valid." };

     try {
          await db.$transaction(async (tx) => {
               const existing = await tx.quotation.findFirst({
                    where: { id, deletedAt: null },
                    select: { id: true, code: true, status: true },
               });
               if (!existing) throw new ActionError("Quotation tidak ditemukan.");
               if (existing.status === nextStatus) return;

               if (existing.status === "DISETUJUI") {
                    const activeInvoices = await tx.invoice.count({
                         where: { quotationId: id, status: "TERBIT", deletedAt: null },
                    });
                    if (activeInvoices > 0) {
                         throw new ActionError(
                              "Quotation ini sudah punya invoice aktif, jadi statusnya dikunci. Void invoicenya dulu bila perlu.",
                         );
                    }
               }

               await tx.quotation.update({ where: { id }, data: { status: nextStatus } });
               await writeAuditLog(tx, {
                    actor: { id: user.id, name: user.name ?? undefined },
                    action: "UPDATE",
                    entity: "Quotation",
                    entityId: id,
                    oldValue: { code: existing.code, status: existing.status },
                    newValue: { code: existing.code, status: nextStatus },
               });
          });
     } catch (e) {
          if (e instanceof ActionError) return { ok: false, error: e.message };
          console.error("changeQuotationStatus gagal:", e);
          return { ok: false, error: "Gagal mengubah status. Coba lagi." };
     }

     revalidatePath("/invoices/quotations");
     return { ok: true };
}

export async function deleteQuotation(id: string): Promise<ActionResult> {
     const user = await requireUser();

     try {
          await db.$transaction(async (tx) => {
               const existing = await tx.quotation.findFirst({
                    where: { id, deletedAt: null },
                    include: quotationFullInclude,
               });
               if (!existing) throw new ActionError("Quotation tidak ditemukan.");

               await tx.quotation.update({ where: { id }, data: { deletedAt: new Date() } });
               await writeAuditLog(tx, {
                    actor: { id: user.id, name: user.name ?? undefined },
                    action: "DELETE",
                    entity: "Quotation",
                    entityId: id,
                    oldValue: toSnapshot(existing),
               });
          });
     } catch (e) {
          if (e instanceof ActionError) return { ok: false, error: e.message };
          console.error("deleteQuotation gagal:", e);
          return { ok: false, error: "Gagal menghapus quotation. Coba lagi." };
     }

     revalidatePath("/invoices/quotations");
     return { ok: true };
}