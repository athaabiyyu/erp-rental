"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import type { ActionResult } from "@/lib/action-result";
import { emptyToNull } from "@/lib/text";
import { writeAuditLog } from "@/lib/audit";
import { nextDocumentNumber } from "@/lib/document-sequence";
import { dateToInputValue, parseDateInput } from "@/lib/date-input";
import { calcInvoiceTotals, parseRateToBp, totalsOfInvoice } from "@/lib/invoice-calc";
import { MAX_QUOTATION_TOTAL, quotationSubtotal } from "@/lib/quotation-calc";
import { TAX_MODES, createInvoiceSchema, voidInvoiceSchema } from "@/lib/validations/invoice";
import { quotationFullInclude } from "@/features/quotations/queries";
import { invoiceFullInclude, type InvoiceFull } from "./queries";

class ActionError extends Error { }

function toSnapshot(inv: InvoiceFull) {
     return {
          code: inv.code,
          bookingId: inv.bookingId,
          quotationId: inv.quotationId,
          status: inv.status,
          invoiceDate: dateToInputValue(inv.invoiceDate),
          dueDate: dateToInputValue(inv.dueDate),
          discount: inv.discount,
          taxEnabled: inv.taxEnabled,
          taxRateBp: inv.taxRateBp,
          taxMode: inv.taxMode,
          notes: inv.notes,
          total: totalsOfInvoice(inv).total,
          groups: inv.groups.map((g) => ({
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

export async function createInvoiceFromQuotation(input: unknown): Promise<ActionResult> {
     const user = await requireUser();

     const parsed = createInvoiceSchema.safeParse(input);
     if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
     }
     const v = parsed.data;

     const invoiceDate = parseDateInput(v.invoiceDate);
     const dueDate = parseDateInput(v.dueDate);
     if (!invoiceDate || !dueDate) return { ok: false, error: "Tanggal tidak valid." };

     const taxRateBp = v.taxEnabled ? parseRateToBp(v.taxRate) : null;
     const taxMode = v.taxEnabled ? (TAX_MODES.find((m) => m === v.taxMode) ?? null) : null;
     if (v.taxEnabled && (taxRateBp === null || taxMode === null)) {
          return { ok: false, error: "Tarif atau mode PPN tidak valid." };
     }

     const actor = { id: user.id, name: user.name ?? undefined };

     try {
          await db.$transaction(async (tx) => {
               const quotation = await tx.quotation.findFirst({
                    where: { id: v.quotationId, deletedAt: null },
                    include: quotationFullInclude,
               });
               if (!quotation) throw new ActionError("Quotation tidak ditemukan.");
               if (quotation.status !== "DISETUJUI") {
                    throw new ActionError("Invoice hanya bisa dibuat dari quotation berstatus Disetujui.");
               }

               const activeCount = await tx.invoice.count({
                    where: { quotationId: quotation.id, status: "TERBIT", deletedAt: null },
               });
               if (activeCount > 0) {
                    throw new ActionError("Quotation ini sudah punya invoice aktif. Void dulu bila ingin membuat ulang.");
               }

               const totals = calcInvoiceTotals(
                    quotationSubtotal(quotation.groups),
                    quotation.discount,
                    taxRateBp !== null && taxMode !== null ? { rateBp: taxRateBp, mode: taxMode } : null,
               );
               if (totals.total > MAX_QUOTATION_TOTAL) throw new ActionError("Total terlalu besar.");

               const code = await nextDocumentNumber(tx, "INV");
               const created = await tx.invoice.create({
                    data: {
                         code,
                         bookingId: quotation.bookingId,
                         quotationId: quotation.id,
                         invoiceDate,
                         dueDate,
                         discount: quotation.discount,
                         taxEnabled: v.taxEnabled,
                         taxRateBp,
                         taxMode,
                         notes: emptyToNull(v.notes),
                         groups: {
                              create: quotation.groups.map((g, gi) => ({
                                   periodStart: g.periodStart,
                                   periodEnd: g.periodEnd,
                                   serviceName: g.serviceName,
                                   route: g.route,
                                   sortOrder: gi,
                                   items: {
                                        create: g.items.map((i, ii) => ({
                                             description: i.description,
                                             qty: i.qty,
                                             unitPrice: i.unitPrice,
                                             sortOrder: ii,
                                        })),
                                   },
                              })),
                         },
                    },
                    include: invoiceFullInclude,
               });

               await writeAuditLog(tx, {
                    actor,
                    action: "CREATE",
                    entity: "Invoice",
                    entityId: created.id,
                    newValue: toSnapshot(created),
               });
          });
     } catch (e) {
          if (e instanceof ActionError) return { ok: false, error: e.message };
          console.error("createInvoiceFromQuotation gagal:", e);
          return { ok: false, error: "Gagal membuat invoice. Coba lagi." };
     }

     revalidatePath("/invoices/invoices");
     revalidatePath("/invoices/quotations");
     return { ok: true };
}

export async function voidInvoice(id: string, input: unknown): Promise<ActionResult> {
     const user = await requireUser();

     const parsed = voidInvoiceSchema.safeParse(input);
     if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? "Alasan tidak valid." };
     }
     const reason = parsed.data.reason;

     try {
          await db.$transaction(async (tx) => {
               const existing = await tx.invoice.findFirst({
                    where: { id, deletedAt: null },
                    select: { id: true, code: true, status: true },
               });
               if (!existing) throw new ActionError("Invoice tidak ditemukan.");
               if (existing.status === "VOID") throw new ActionError("Invoice ini sudah di-void.");

               const activePayments = await tx.payment.count({ where: { invoiceId: id, voidedAt: null } });
               if (activePayments > 0) {
                    throw new ActionError(
                         "Invoice ini sudah punya pembayaran aktif. Batalkan pembayarannya dulu sebelum void.",
                    );
               }

               await tx.invoice.update({
                    where: { id },
                    data: { status: "VOID", voidReason: reason, voidedAt: new Date() },
               });
               await writeAuditLog(tx, {
                    actor: { id: user.id, name: user.name ?? undefined },
                    action: "VOID",
                    entity: "Invoice",
                    entityId: id,
                    oldValue: { code: existing.code, status: existing.status },
                    newValue: { code: existing.code, status: "VOID", voidReason: reason },
               });
          });
     } catch (e) {
          if (e instanceof ActionError) return { ok: false, error: e.message };
          console.error("voidInvoice gagal:", e);
          return { ok: false, error: "Gagal void invoice. Coba lagi." };
     }

     revalidatePath("/invoices/invoices");
     revalidatePath("/invoices/quotations");
     return { ok: true };
}

export async function deleteInvoicePermanently(id: string): Promise<ActionResult> {
     const user = await requireUser();

     try {
          await db.$transaction(async (tx) => {
               const invoice = await tx.invoice.findFirst({
                    where: { id, deletedAt: null },
                    include: invoiceFullInclude,
               });
               if (!invoice) throw new ActionError("Invoice tidak ditemukan.");

               const payments = await tx.payment.findMany({
                    where: { invoiceId: id },
                    select: {
                         id: true,
                         paymentDate: true,
                         amount: true,
                         type: true,
                         method: true,
                         bankAccountId: true,
                         notes: true,
                         voidReason: true,
                         voidedAt: true,
                         createdAt: true,
                    },
               });
               const paymentIds = payments.map((payment) => payment.id);
               const activeMatches = paymentIds.length
                    ? await tx.bankReconciliationMatch.count({
                           where: {
                                sourceType: "PAYMENT",
                                sourceId: { in: paymentIds },
                                unmatchedAt: null,
                           },
                      })
                    : 0;
               if (activeMatches > 0) {
                    throw new ActionError("Unmatch pembayaran dari rekonsiliasi terlebih dahulu sebelum menghapus invoice.");
               }

               await writeAuditLog(tx, {
                    actor: { id: user.id, name: user.name ?? undefined },
                    action: "DELETE",
                    entity: "Invoice",
                    entityId: id,
                    oldValue: { invoice: toSnapshot(invoice), payments },
                    newValue: { permanentlyDeleted: true, paymentCount: payments.length },
               });
               await tx.payment.deleteMany({ where: { invoiceId: id } });
               await tx.invoice.delete({ where: { id } });
          });
     } catch (e) {
          if (e instanceof ActionError) return { ok: false, error: e.message };
          console.error("deleteInvoicePermanently gagal:", e);
          return { ok: false, error: "Gagal menghapus invoice permanen. Coba lagi." };
     }

     revalidatePath("/invoices/invoices");
     revalidatePath("/invoices/quotations");
     revalidatePath("/finance");
     revalidatePath("/reports");
     revalidatePath("/");
     return { ok: true };
}