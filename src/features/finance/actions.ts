"use server";

import { randomUUID } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { writeAuditLog } from "@/lib/audit";
import type { ActionResult } from "@/lib/action-result";
import { parseDateInput } from "@/lib/date-input";
import { parseRupiahInput } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { emptyToNull } from "@/lib/text";
import { assertNotReconciled } from "./reconciliation-guards";
import { expenseSchema, transferSchema, type ExpenseValues, type TransferValues } from "@/lib/validations/finance";

class ActionError extends Error {}

function fail(error: unknown, label: string): ActionResult {
     if (error instanceof ActionError) return { ok: false, error: error.message };
     console.error(label, error);
     return { ok: false, error: "Terjadi kesalahan. Coba lagi." };
}

function toExpenseData(values: ExpenseValues) {
     const amount = parseRupiahInput(values.amount);
     const expenseDate = parseDateInput(values.expenseDate);
     if (amount === null || amount <= BigInt(0) || expenseDate === null) {
          throw new ActionError("Data pengeluaran tidak valid.");
     }
     return {
          category: values.category,
          description: values.description,
          amount,
          expenseDate,
          bankAccountId: values.bankAccountId,
          notes: emptyToNull(values.notes),
     };
}

function toTransferData(values: TransferValues) {
     const amount = parseRupiahInput(values.amount);
     const transactionDate = parseDateInput(values.transactionDate);
     if (amount === null || amount <= BigInt(0) || transactionDate === null) {
          throw new ActionError("Data transfer tidak valid.");
     }
     if (values.fromBankAccountId === values.toBankAccountId) {
          throw new ActionError("Rekening asal dan tujuan harus berbeda.");
     }
     return {
          amount,
          transactionDate,
          fromBankAccountId: values.fromBankAccountId,
          toBankAccountId: values.toBankAccountId,
          notes: emptyToNull(values.notes),
     };
}

async function assertActiveAccounts(
     tx: Prisma.TransactionClient,
     accountIds: string[],
     unchangedIds: string[] = [],
) {
     const requiredIds = [...new Set(accountIds.filter((id) => !unchangedIds.includes(id)))];
     if (requiredIds.length === 0) return;

     const activeAccounts = await tx.bankAccount.findMany({
          where: { id: { in: requiredIds }, isActive: true },
          select: { id: true },
     });
     if (activeAccounts.length !== requiredIds.length) {
          throw new ActionError("Rekening tidak ditemukan atau sudah nonaktif.");
     }
}

function refreshFinance(...accountIds: Array<string | null | undefined>) {
     revalidatePath("/finance");
     revalidatePath("/finance/expenses");
     revalidatePath("/finance/transfers");
     for (const id of new Set(accountIds.filter((value): value is string => Boolean(value)))) {
          revalidatePath(`/finance/${id}`);
     }
}

export async function createExpense(input: ExpenseValues): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };
     const parsed = expenseSchema.safeParse(input);
     if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };

     try {
          const accountId = await db.$transaction(async (tx) => {
               const data = toExpenseData(parsed.data);
               await assertActiveAccounts(tx, [data.bankAccountId]);
               const created = await tx.expense.create({ data });
               await writeAuditLog(tx, {
                    actor,
                    action: "CREATE",
                    entity: "Expense",
                    entityId: created.id,
                    newValue: created,
               });
               return created.bankAccountId;
          });
          refreshFinance(accountId);
          return { ok: true };
     } catch (error) {
          return fail(error, "createExpense");
     }
}

export async function updateExpense(id: string, input: ExpenseValues): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };
     const parsed = expenseSchema.safeParse(input);
     if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };

     try {
          const accountIds = await db.$transaction(async (tx) => {
               const old = await tx.expense.findFirst({ where: { id, deletedAt: null } });
               if (!old) throw new ActionError("Pengeluaran tidak ditemukan.");
               try {
                    await assertNotReconciled(tx, "EXPENSE", [id]);
               } catch (error) {
                    if (error instanceof Error) throw new ActionError(error.message);
                    throw error;
               }
               const data = toExpenseData(parsed.data);
               await assertActiveAccounts(tx, [data.bankAccountId], [old.bankAccountId]);
               const updated = await tx.expense.update({ where: { id }, data });
               await writeAuditLog(tx, {
                    actor,
                    action: "UPDATE",
                    entity: "Expense",
                    entityId: id,
                    oldValue: old,
                    newValue: updated,
               });
               return [old.bankAccountId, updated.bankAccountId];
          });
          refreshFinance(...accountIds);
          return { ok: true };
     } catch (error) {
          return fail(error, "updateExpense");
     }
}

export async function deleteExpense(id: string): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };

     try {
          const accountId = await db.$transaction(async (tx) => {
               const old = await tx.expense.findFirst({ where: { id, deletedAt: null } });
               if (!old) throw new ActionError("Pengeluaran tidak ditemukan.");
               try {
                    await assertNotReconciled(tx, "EXPENSE", [id]);
               } catch (error) {
                    if (error instanceof Error) throw new ActionError(error.message);
                    throw error;
               }
               const updated = await tx.expense.update({ where: { id }, data: { deletedAt: new Date() } });
               await writeAuditLog(tx, {
                    actor,
                    action: "DELETE",
                    entity: "Expense",
                    entityId: id,
                    oldValue: old,
                    newValue: updated,
               });
               return old.bankAccountId;
          });
          refreshFinance(accountId);
          return { ok: true };
     } catch (error) {
          return fail(error, "deleteExpense");
     }
}

export async function createTransfer(input: TransferValues): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };
     const parsed = transferSchema.safeParse(input);
     if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };

     try {
          const data = toTransferData(parsed.data);
          const accountIds = await db.$transaction(async (tx) => {
               await assertActiveAccounts(tx, [data.fromBankAccountId, data.toBankAccountId]);
               const transferId = randomUUID();
               const common = {
                    transferId,
                    amount: data.amount,
                    transactionDate: data.transactionDate,
                    notes: data.notes,
               };
               const outgoing = await tx.cashTransaction.create({
                    data: {
                         ...common,
                         direction: "KELUAR",
                         bankAccountId: data.fromBankAccountId,
                         counterpartAccountId: data.toBankAccountId,
                    },
               });
               const incoming = await tx.cashTransaction.create({
                    data: {
                         ...common,
                         direction: "MASUK",
                         bankAccountId: data.toBankAccountId,
                         counterpartAccountId: data.fromBankAccountId,
                    },
               });
               await Promise.all([
                    writeAuditLog(tx, {
                         actor,
                         action: "CREATE",
                         entity: "CashTransaction",
                         entityId: outgoing.id,
                         newValue: outgoing,
                    }),
                    writeAuditLog(tx, {
                         actor,
                         action: "CREATE",
                         entity: "CashTransaction",
                         entityId: incoming.id,
                         newValue: incoming,
                    }),
               ]);
               return [data.fromBankAccountId, data.toBankAccountId];
          });
          refreshFinance(...accountIds);
          return { ok: true };
     } catch (error) {
          return fail(error, "createTransfer");
     }
}

export async function updateTransfer(transferId: string, input: TransferValues): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };
     const parsed = transferSchema.safeParse(input);
     if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };

     try {
          const data = toTransferData(parsed.data);
          const accountIds = await db.$transaction(async (tx) => {
               const oldRows = await tx.cashTransaction.findMany({
                    where: { transferId, deletedAt: null },
                    orderBy: { direction: "asc" },
               });
               const outgoing = oldRows.find((row) => row.direction === "KELUAR");
               const incoming = oldRows.find((row) => row.direction === "MASUK");
               if (oldRows.length !== 2 || !outgoing || !incoming) {
                    throw new ActionError("Pasangan transfer tidak lengkap atau sudah dihapus.");
               }
               try {
                    await assertNotReconciled(tx, "CASH_TRANSACTION", oldRows.map((row) => row.id));
               } catch (error) {
                    if (error instanceof Error) throw new ActionError(error.message);
                    throw error;
               }

               await assertActiveAccounts(
                    tx,
                    [data.fromBankAccountId, data.toBankAccountId],
                    [outgoing.bankAccountId, incoming.bankAccountId],
               );
               const common = {
                    amount: data.amount,
                    transactionDate: data.transactionDate,
                    notes: data.notes,
               };
               const [updatedOutgoing, updatedIncoming] = await Promise.all([
                    tx.cashTransaction.update({
                         where: { id: outgoing.id },
                         data: {
                              ...common,
                              bankAccountId: data.fromBankAccountId,
                              counterpartAccountId: data.toBankAccountId,
                         },
                    }),
                    tx.cashTransaction.update({
                         where: { id: incoming.id },
                         data: {
                              ...common,
                              bankAccountId: data.toBankAccountId,
                              counterpartAccountId: data.fromBankAccountId,
                         },
                    }),
               ]);
               await Promise.all([
                    writeAuditLog(tx, {
                         actor,
                         action: "UPDATE",
                         entity: "CashTransaction",
                         entityId: outgoing.id,
                         oldValue: outgoing,
                         newValue: updatedOutgoing,
                    }),
                    writeAuditLog(tx, {
                         actor,
                         action: "UPDATE",
                         entity: "CashTransaction",
                         entityId: incoming.id,
                         oldValue: incoming,
                         newValue: updatedIncoming,
                    }),
               ]);
               return [
                    outgoing.bankAccountId,
                    incoming.bankAccountId,
                    updatedOutgoing.bankAccountId,
                    updatedIncoming.bankAccountId,
               ];
          });
          refreshFinance(...accountIds);
          return { ok: true };
     } catch (error) {
          return fail(error, "updateTransfer");
     }
}

export async function deleteTransfer(transferId: string): Promise<ActionResult> {
     const user = await requireUser();
     const actor = { id: user.id, name: user.name ?? undefined };

     try {
          const result = await db.$transaction(async (tx) => {
               const rows = await tx.cashTransaction.findMany({ where: { transferId, deletedAt: null } });
               const outgoing = rows.find((row) => row.direction === "KELUAR");
               const incoming = rows.find((row) => row.direction === "MASUK");
               if (rows.length !== 2 || !outgoing || !incoming) {
                    throw new ActionError("Pasangan transfer tidak lengkap atau sudah dihapus.");
               }
               try {
                    await assertNotReconciled(tx, "CASH_TRANSACTION", rows.map((row) => row.id));
               } catch (error) {
                    if (error instanceof Error) throw new ActionError(error.message);
                    throw error;
               }
               const deletedAt = new Date();
               const [deletedOutgoing, deletedIncoming] = await Promise.all([
                    tx.cashTransaction.update({ where: { id: outgoing.id }, data: { deletedAt } }),
                    tx.cashTransaction.update({ where: { id: incoming.id }, data: { deletedAt } }),
               ]);
               await Promise.all([
                    writeAuditLog(tx, {
                         actor,
                         action: "DELETE",
                         entity: "CashTransaction",
                         entityId: outgoing.id,
                         oldValue: outgoing,
                         newValue: deletedOutgoing,
                    }),
                    writeAuditLog(tx, {
                         actor,
                         action: "DELETE",
                         entity: "CashTransaction",
                         entityId: incoming.id,
                         oldValue: incoming,
                         newValue: deletedIncoming,
                    }),
               ]);
               return [outgoing.bankAccountId, incoming.bankAccountId];
          });
          refreshFinance(...result);
          return { ok: true };
     } catch (error) {
          return fail(error, "deleteTransfer");
     }
}
