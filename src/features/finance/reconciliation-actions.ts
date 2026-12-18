"use server";

import type { Prisma, ReconciliationSourceType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { writeAuditLog } from "@/lib/audit";
import type { ActionResult } from "@/lib/action-result";
import { dateToInputValue, parseDateInput } from "@/lib/date-input";
import { reconciliationDifference } from "@/lib/aging-calc";
import { requireUser } from "@/lib/session";
import { emptyToNull } from "@/lib/text";
import {
     reconciliationMovementSchema,
     reconciliationSchema,
     type ReconciliationMovementValues,
     type ReconciliationValues,
} from "@/lib/validations/finance";

class ReconciliationActionError extends Error {}
type ActionFailure = { ok: false; error: string };

type MovementSnapshot = {
     date: Date;
     direction: "MASUK" | "KELUAR";
     amount: bigint;
     description: string;
};

function failure(error: unknown, label: string): ActionFailure {
     if (error instanceof ReconciliationActionError) return { ok: false, error: error.message };
     console.error(label, error);
     return { ok: false, error: "Terjadi kesalahan. Coba lagi." };
}

async function systemBalanceAt(
     tx: Prisma.TransactionClient,
     bankAccountId: string,
     endDate: Date,
): Promise<bigint> {
     const [account, payments, costs, expenses, transfers] = await Promise.all([
          tx.bankAccount.findUnique({ where: { id: bankAccountId }, select: { openingBalance: true } }),
          tx.payment.aggregate({
               where: {
                    bankAccountId,
                    voidedAt: null,
                    paymentDate: { lte: endDate },
                    invoice: { is: { status: "TERBIT", deletedAt: null } },
               },
               _sum: { amount: true },
          }),
          tx.costItem.aggregate({
               where: { bankAccountId, status: "LUNAS", deletedAt: null, paidDate: { lte: endDate } },
               _sum: { amount: true },
          }),
          tx.expense.aggregate({
               where: { bankAccountId, deletedAt: null, expenseDate: { lte: endDate } },
               _sum: { amount: true },
          }),
          tx.cashTransaction.groupBy({
               by: ["direction"],
               where: { bankAccountId, deletedAt: null, transactionDate: { lte: endDate } },
               _sum: { amount: true },
          }),
     ]);
     if (!account) throw new ReconciliationActionError("Rekening tidak ditemukan.");
     const transferTotal = (direction: "MASUK" | "KELUAR") =>
          transfers.find((row) => row.direction === direction)?._sum.amount ?? BigInt(0);
     return (
          account.openingBalance +
          (payments._sum.amount ?? BigInt(0)) +
          transferTotal("MASUK") -
          (costs._sum.amount ?? BigInt(0)) -
          (expenses._sum.amount ?? BigInt(0)) -
          transferTotal("KELUAR")
     );
}

export async function createReconciliation(input: ReconciliationValues) {
     const user = await requireUser();
     const parsed = reconciliationSchema.safeParse(input);
     if (!parsed.success) {
          return { ok: false as const, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
     }
     const periodStart = parseDateInput(parsed.data.periodStart);
     const periodEnd = parseDateInput(parsed.data.periodEnd);
     if (!periodStart || !periodEnd) return { ok: false as const, error: "Tanggal periode tidak valid." };

     try {
          const created = await db.$transaction(async (tx) => {
               const systemBalance = await systemBalanceAt(tx, parsed.data.bankAccountId, periodEnd);
               const statementBalance = BigInt(parsed.data.statementBalance);
               const reconciliation = await tx.bankReconciliation.create({
                    data: {
                         bankAccountId: parsed.data.bankAccountId,
                         periodStart,
                         periodEnd,
                         statementBalance,
                         systemBalance,
                         difference: reconciliationDifference(statementBalance, systemBalance),
                         notes: emptyToNull(parsed.data.notes),
                    },
               });
               await writeAuditLog(tx, {
                    actor: { id: user.id, name: user.name ?? undefined },
                    action: "CREATE",
                    entity: "BankReconciliation",
                    entityId: reconciliation.id,
                    newValue: reconciliation,
               });
               return reconciliation;
          });
          revalidatePath("/finance/reconciliation");
          return { ok: true as const, reconciliationId: created.id };
     } catch (error) {
          return failure(error, "createReconciliation");
     }
}

async function findMovementSnapshot(
     tx: Prisma.TransactionClient,
     reconciliation: { bankAccountId: string; periodStart: Date; periodEnd: Date },
     sourceType: ReconciliationSourceType,
     sourceId: string,
): Promise<MovementSnapshot | null> {
     const range = { gte: reconciliation.periodStart, lte: reconciliation.periodEnd };
     switch (sourceType) {
          case "PAYMENT": {
               const payment = await tx.payment.findFirst({
                    where: {
                         id: sourceId,
                         bankAccountId: reconciliation.bankAccountId,
                         paymentDate: range,
                         voidedAt: null,
                         invoice: { is: { status: "TERBIT", deletedAt: null } },
                    },
                    include: { invoice: { select: { code: true } } },
               });
               return payment
                    ? {
                           date: payment.paymentDate,
                           direction: "MASUK",
                           amount: payment.amount,
                           description: `Pembayaran ${payment.invoice.code}`,
                      }
                    : null;
          }
          case "COST_ITEM": {
               const cost = await tx.costItem.findFirst({
                    where: {
                         id: sourceId,
                         bankAccountId: reconciliation.bankAccountId,
                         paidDate: range,
                         status: "LUNAS",
                         deletedAt: null,
                    },
                    include: { booking: { select: { code: true } } },
               });
               return cost?.paidDate
                    ? {
                           date: cost.paidDate,
                           direction: "KELUAR",
                           amount: cost.amount,
                           description: `Biaya ${cost.booking.code} — ${cost.description}`,
                      }
                    : null;
          }
          case "EXPENSE": {
               const expense = await tx.expense.findFirst({
                    where: { id: sourceId, bankAccountId: reconciliation.bankAccountId, expenseDate: range, deletedAt: null },
               });
               return expense
                    ? {
                           date: expense.expenseDate,
                           direction: "KELUAR",
                           amount: expense.amount,
                           description: `Pengeluaran ${expense.category} — ${expense.description}`,
                      }
                    : null;
          }
          case "CASH_TRANSACTION": {
               const transfer = await tx.cashTransaction.findFirst({
                    where: {
                         id: sourceId,
                         bankAccountId: reconciliation.bankAccountId,
                         transactionDate: range,
                         deletedAt: null,
                    },
                    include: { counterpartAccount: { select: { name: true } } },
               });
               return transfer
                    ? {
                           date: transfer.transactionDate,
                           direction: transfer.direction,
                           amount: transfer.amount,
                           description: `${transfer.direction === "MASUK" ? "Transfer dari" : "Transfer ke"} ${transfer.counterpartAccount.name}${transfer.notes ? ` — ${transfer.notes}` : ""}`,
                      }
                    : null;
          }
     }
     return null;
}

export async function matchReconciliationMovement(input: ReconciliationMovementValues): Promise<ActionResult> {
     const user = await requireUser();
     const parsed = reconciliationMovementSchema.safeParse(input);
     if (!parsed.success) return { ok: false, error: "Mutasi tidak valid." };
     const { reconciliationId, sourceType, sourceId } = parsed.data;

     try {
          await db.$transaction(async (tx) => {
               const reconciliation = await tx.bankReconciliation.findUnique({
                    where: { id: reconciliationId },
                    select: { id: true, bankAccountId: true, periodStart: true, periodEnd: true },
               });
               if (!reconciliation) throw new ReconciliationActionError("Rekonsiliasi tidak ditemukan.");
               const snapshot = await findMovementSnapshot(tx, reconciliation, sourceType, sourceId);
               if (!snapshot) throw new ReconciliationActionError("Mutasi sudah berubah atau berada di luar periode rekonsiliasi.");
               const existing = await tx.bankReconciliationMatch.findFirst({
                    where: { sourceType, sourceId, unmatchedAt: null },
                    select: { id: true },
               });
               if (existing) throw new ReconciliationActionError("Mutasi sudah dicocokkan dengan rekonsiliasi lain.");
               const match = await tx.bankReconciliationMatch.create({
                    data: {
                         reconciliationId,
                         sourceType,
                         sourceId,
                         transactionDate: snapshot.date,
                         direction: snapshot.direction,
                         amount: snapshot.amount,
                         description: snapshot.description,
                    },
               });
               await writeAuditLog(tx, {
                    actor: { id: user.id, name: user.name ?? undefined },
                    action: "MATCH",
                    entity: "BankReconciliationMatch",
                    entityId: match.id,
                    newValue: {
                         reconciliationId,
                         sourceType,
                         sourceId,
                         date: dateToInputValue(snapshot.date),
                         direction: snapshot.direction,
                         amount: snapshot.amount,
                         description: snapshot.description,
                    },
               });
          });
          revalidatePath(`/finance/reconciliation/${reconciliationId}`);
          revalidatePath("/finance/reconciliation");
          return { ok: true };
     } catch (error) {
          return failure(error, "matchReconciliationMovement");
     }
}

export async function unmatchReconciliationMovement(input: ReconciliationMovementValues): Promise<ActionResult> {
     const user = await requireUser();
     const parsed = reconciliationMovementSchema.safeParse(input);
     if (!parsed.success) return { ok: false, error: "Mutasi tidak valid." };
     const { reconciliationId, sourceType, sourceId } = parsed.data;

     try {
          await db.$transaction(async (tx) => {
               const match = await tx.bankReconciliationMatch.findFirst({
                    where: { reconciliationId, sourceType, sourceId, unmatchedAt: null },
               });
               if (!match) throw new ReconciliationActionError("Mutasi yang cocok tidak ditemukan.");
               const updated = await tx.bankReconciliationMatch.update({
                    where: { id: match.id },
                    data: { unmatchedAt: new Date() },
               });
               await writeAuditLog(tx, {
                    actor: { id: user.id, name: user.name ?? undefined },
                    action: "UNMATCH",
                    entity: "BankReconciliationMatch",
                    entityId: match.id,
                    oldValue: match,
                    newValue: updated,
               });
          });
          revalidatePath(`/finance/reconciliation/${reconciliationId}`);
          revalidatePath("/finance/reconciliation");
          return { ok: true };
     } catch (error) {
          return failure(error, "unmatchReconciliationMovement");
     }
}
