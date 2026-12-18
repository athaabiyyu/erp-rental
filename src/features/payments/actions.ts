"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import type { ActionResult } from "@/lib/action-result";
import { emptyToNull } from "@/lib/text";
import { writeAuditLog } from "@/lib/audit";
import { assertNotReconciled } from "@/features/finance/reconciliation-guards";
import { dateToInputValue, parseDateInput } from "@/lib/date-input";
import { formatRupiah } from "@/lib/format";
import { parseRupiahInput } from "@/lib/money";
import { totalsOfInvoice } from "@/lib/invoice-calc";
import { isOverpayment, remainingAmount, totalPaid } from "@/lib/payment-calc";
import {
     PAYMENT_METHODS,
     PAYMENT_TYPES,
     createPaymentSchema,
     voidPaymentSchema,
} from "@/lib/validations/payment";

class ActionError extends Error { }

export async function createPayment(input: unknown): Promise<ActionResult> {
     const user = await requireUser();

     const parsed = createPaymentSchema.safeParse(input);
     if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
     }
     const v = parsed.data;

     const paymentDate = parseDateInput(v.paymentDate);
     const amount = parseRupiahInput(v.amount);
     const type = PAYMENT_TYPES.find((t) => t === v.type);
     const method = PAYMENT_METHODS.find((m) => m === v.method);
     if (!paymentDate || amount === null || amount <= BigInt(0) || !type || !method) {
          return { ok: false, error: "Data pembayaran tidak valid." };
     }

     const actor = { id: user.id, name: user.name ?? undefined };

     try {
          await db.$transaction(async (tx) => {
               const invoice = await tx.invoice.findFirst({
                    where: { id: v.invoiceId, deletedAt: null },
                    include: {
                         groups: { include: { items: true } },
                         payments: { where: { voidedAt: null }, select: { amount: true } },
                    },
               });
               if (!invoice) throw new ActionError("Invoice tidak ditemukan.");
               if (invoice.status === "VOID") throw new ActionError("Invoice yang sudah di-void tidak bisa dibayar.");

               const bank = await tx.bankAccount.findFirst({
                    where: { id: v.bankAccountId, isActive: true },
                    select: { id: true, name: true },
               });
               if (!bank) throw new ActionError("Rekening tujuan tidak ditemukan atau sudah nonaktif.");

               const total = totalsOfInvoice(invoice).total;
               const remaining = remainingAmount(total, totalPaid(invoice.payments));
               if (remaining === BigInt(0)) throw new ActionError("Invoice ini sudah lunas.");
               if (isOverpayment(amount, remaining)) {
                    throw new ActionError(`Jumlah melebihi sisa tagihan (${formatRupiah(remaining)}).`);
               }

               const created = await tx.payment.create({
                    data: {
                         invoiceId: invoice.id,
                         paymentDate,
                         amount,
                         type,
                         method,
                         bankAccountId: bank.id,
                         notes: emptyToNull(v.notes),
                    },
               });

               await writeAuditLog(tx, {
                    actor,
                    action: "CREATE",
                    entity: "Payment",
                    entityId: created.id,
                    newValue: {
                         invoiceId: invoice.id,
                         invoiceCode: invoice.code,
                         paymentDate: dateToInputValue(created.paymentDate),
                         amount: created.amount,
                         type: created.type,
                         method: created.method,
                         bankAccount: bank.name,
                         notes: created.notes,
                    },
               });
          });
     } catch (e) {
          if (e instanceof ActionError) return { ok: false, error: e.message };
          console.error("createPayment gagal:", e);
          return { ok: false, error: "Gagal mencatat pembayaran. Coba lagi." };
     }

     revalidatePath("/invoices/invoices");
     return { ok: true };
}

export async function voidPayment(id: string, input: unknown): Promise<ActionResult> {
     const user = await requireUser();

     const parsed = voidPaymentSchema.safeParse(input);
     if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? "Alasan tidak valid." };
     }
     const reason = parsed.data.reason;

     try {
          await db.$transaction(async (tx) => {
               const existing = await tx.payment.findFirst({
                    where: { id },
                    include: { invoice: { select: { code: true } } },
               });
               if (!existing) throw new ActionError("Pembayaran tidak ditemukan.");
               if (existing.voidedAt) throw new ActionError("Pembayaran ini sudah dibatalkan.");
               try {
                    await assertNotReconciled(tx, "PAYMENT", [id]);
               } catch (error) {
                    if (error instanceof Error) throw new ActionError(error.message);
                    throw error;
               }

               await tx.payment.update({
                    where: { id },
                    data: { voidedAt: new Date(), voidReason: reason },
               });

               await writeAuditLog(tx, {
                    actor: { id: user.id, name: user.name ?? undefined },
                    action: "VOID",
                    entity: "Payment",
                    entityId: id,
                    oldValue: {
                         invoiceCode: existing.invoice.code,
                         amount: existing.amount,
                         type: existing.type,
                         paymentDate: dateToInputValue(existing.paymentDate),
                         voided: false,
                    },
                    newValue: {
                         invoiceCode: existing.invoice.code,
                         amount: existing.amount,
                         voided: true,
                         voidReason: reason,
                    },
               });
          });
     } catch (e) {
          if (e instanceof ActionError) return { ok: false, error: e.message };
          console.error("voidPayment gagal:", e);
          return { ok: false, error: "Gagal membatalkan pembayaran. Coba lagi." };
     }

     revalidatePath("/invoices/invoices");
     return { ok: true };
}