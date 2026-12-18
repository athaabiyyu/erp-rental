import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { dateToInputValue } from "@/lib/date-input";
import { buildPageMeta } from "@/lib/pagination";
import type { CashDirection } from "@/lib/cash-calc";
import type { ReconciliationSourceType } from "@prisma/client";
import { PAGE_SIZE } from "@/lib/pagination";

export type ReconciliationListRow = {
     id: string;
     bankAccountId: string;
     bankAccountName: string;
     periodStart: string;
     periodEnd: string;
     statementBalance: bigint;
     systemBalance: bigint;
     difference: bigint;
     matchCount: number;
};

export type ReconciliationMovement = {
     sourceType: ReconciliationSourceType;
     sourceId: string;
     date: string;
     direction: CashDirection;
     amount: bigint;
     description: string;
};

export async function listReconciliations(page: number) {
     const total = await db.bankReconciliation.count();
     const meta = buildPageMeta(total, page);
     const records = await db.bankReconciliation.findMany({
          include: {
               bankAccount: { select: { name: true } },
               matches: { where: { unmatchedAt: null }, select: { id: true } },
          },
          orderBy: [{ periodEnd: "desc" }, { createdAt: "desc" }],
          skip: meta.skip,
          take: meta.take,
     });
     const items: ReconciliationListRow[] = records.map((record) => ({
          id: record.id,
          bankAccountId: record.bankAccountId,
          bankAccountName: record.bankAccount.name,
          periodStart: dateToInputValue(record.periodStart),
          periodEnd: dateToInputValue(record.periodEnd),
          statementBalance: record.statementBalance,
          systemBalance: record.systemBalance,
          difference: record.difference,
          matchCount: record.matches.length,
     }));
     return { items, total, page: meta.page, totalPages: meta.totalPages };
}

function sourceKey(sourceType: ReconciliationSourceType, sourceId: string) {
     return `${sourceType}:${sourceId}`;
}

function movementCompare(a: ReconciliationMovement, b: ReconciliationMovement) {
     const dateOrder = a.date.localeCompare(b.date);
     if (dateOrder !== 0) return dateOrder;
     const directionOrder = a.direction === b.direction ? 0 : a.direction === "MASUK" ? -1 : 1;
     if (directionOrder !== 0) return directionOrder;
     return sourceKey(a.sourceType, a.sourceId).localeCompare(sourceKey(b.sourceType, b.sourceId));
}

export async function getReconciliationDetail(id: string, requestedPage: number) {
     const record = await db.bankReconciliation.findUnique({
          where: { id },
          include: { bankAccount: { select: { id: true, name: true, type: true } } },
     });
     if (!record) return null;

     const from = record.periodStart;
     const to = record.periodEnd;
     const activeMatches = await db.bankReconciliationMatch.findMany({
          where: { unmatchedAt: null },
          select: { sourceType: true, sourceId: true },
     });
     const excludedIds = (type: ReconciliationSourceType) =>
          activeMatches.filter((match) => match.sourceType === type).map((match) => match.sourceId);
     const activePeriodPayment: Prisma.PaymentWhereInput = {
          bankAccountId: record.bankAccountId,
          voidedAt: null,
          paymentDate: { gte: from, lte: to },
          invoice: { is: { status: "TERBIT", deletedAt: null } },
     };
     const activePeriodCost: Prisma.CostItemWhereInput = {
          bankAccountId: record.bankAccountId,
          status: "LUNAS",
          deletedAt: null,
          paidDate: { gte: from, lte: to },
     };
     const activePeriodExpense: Prisma.ExpenseWhereInput = {
          bankAccountId: record.bankAccountId,
          deletedAt: null,
          expenseDate: { gte: from, lte: to },
     };
     const activePeriodTransfer: Prisma.CashTransactionWhereInput = {
          bankAccountId: record.bankAccountId,
          deletedAt: null,
          transactionDate: { gte: from, lte: to },
     };

     const currentMatches = await db.bankReconciliationMatch.findMany({
          where: { reconciliationId: id },
          orderBy: [{ transactionDate: "asc" }, { createdAt: "asc" }],
     });
     const counts = await Promise.all([
          db.payment.count({ where: { ...activePeriodPayment, id: { notIn: excludedIds("PAYMENT") } } }),
          db.costItem.count({ where: { ...activePeriodCost, id: { notIn: excludedIds("COST_ITEM") } } }),
          db.expense.count({ where: { ...activePeriodExpense, id: { notIn: excludedIds("EXPENSE") } } }),
          db.cashTransaction.count({
               where: { ...activePeriodTransfer, id: { notIn: excludedIds("CASH_TRANSACTION") } },
          }),
     ]);
     const total = counts.reduce((sum, count) => sum + count, 0);
     const pageMeta = buildPageMeta(total, requestedPage);
     const take = pageMeta.skip + PAGE_SIZE;
     const [payments, costs, expenses, transfers] = await Promise.all([
          db.payment.findMany({
               where: { ...activePeriodPayment, id: { notIn: excludedIds("PAYMENT") } },
               orderBy: [{ paymentDate: "asc" }, { id: "asc" }],
               take,
               select: { id: true, paymentDate: true, amount: true, invoice: { select: { code: true } } },
          }),
          db.costItem.findMany({
               where: { ...activePeriodCost, id: { notIn: excludedIds("COST_ITEM") } },
               orderBy: [{ paidDate: "asc" }, { id: "asc" }],
               take,
               select: { id: true, paidDate: true, amount: true, description: true, booking: { select: { code: true } } },
          }),
          db.expense.findMany({
               where: { ...activePeriodExpense, id: { notIn: excludedIds("EXPENSE") } },
               orderBy: [{ expenseDate: "asc" }, { id: "asc" }],
               take,
               select: { id: true, expenseDate: true, amount: true, category: true, description: true },
          }),
          db.cashTransaction.findMany({
               where: { ...activePeriodTransfer, id: { notIn: excludedIds("CASH_TRANSACTION") } },
               orderBy: [{ transactionDate: "asc" }, { id: "asc" }],
               take,
               select: {
                    id: true,
                    transactionDate: true,
                    amount: true,
                    direction: true,
                    counterpartAccount: { select: { name: true } },
                    notes: true,
               },
          }),
     ]);
     const candidates: ReconciliationMovement[] = [
          ...payments.map((payment) => ({
               sourceType: "PAYMENT" as const,
               sourceId: payment.id,
               date: dateToInputValue(payment.paymentDate),
               direction: "MASUK" as const,
               amount: payment.amount,
               description: `Pembayaran ${payment.invoice.code}`,
          })),
          ...costs.flatMap((cost) =>
               cost.paidDate
                    ? [{
                           sourceType: "COST_ITEM" as const,
                           sourceId: cost.id,
                           date: dateToInputValue(cost.paidDate),
                           direction: "KELUAR" as const,
                           amount: cost.amount,
                           description: `Biaya ${cost.booking.code} — ${cost.description}`,
                      }]
                    : [],
          ),
          ...expenses.map((expense) => ({
               sourceType: "EXPENSE" as const,
               sourceId: expense.id,
               date: dateToInputValue(expense.expenseDate),
               direction: "KELUAR" as const,
               amount: expense.amount,
               description: `Pengeluaran ${expense.category} — ${expense.description}`,
          })),
          ...transfers.map((transfer) => ({
               sourceType: "CASH_TRANSACTION" as const,
               sourceId: transfer.id,
               date: dateToInputValue(transfer.transactionDate),
               direction: transfer.direction,
               amount: transfer.amount,
               description: `${transfer.direction === "MASUK" ? "Transfer dari" : "Transfer ke"} ${transfer.counterpartAccount.name}${transfer.notes ? ` — ${transfer.notes}` : ""}`,
          })),
     ];
     const items = candidates.sort(movementCompare).slice(pageMeta.skip, pageMeta.skip + PAGE_SIZE);
     const activeCurrentMatches = currentMatches.filter((match) => match.unmatchedAt === null);

     return {
          record: {
               id: record.id,
               bankAccountId: record.bankAccountId,
               bankAccountName: record.bankAccount.name,
               bankAccountType: record.bankAccount.type,
               periodStart: dateToInputValue(record.periodStart),
               periodEnd: dateToInputValue(record.periodEnd),
               statementBalance: record.statementBalance,
               systemBalance: record.systemBalance,
               difference: record.difference,
               notes: record.notes ?? "",
          },
          matched: currentMatches.map((match) => ({
               id: match.id,
               sourceType: match.sourceType,
               sourceId: match.sourceId,
               date: dateToInputValue(match.transactionDate),
               direction: match.direction,
               amount: match.amount,
               description: match.description,
               isMatched: match.unmatchedAt === null,
          })),
          activeMatchedCount: activeCurrentMatches.length,
          items,
          total,
          page: pageMeta.page,
          totalPages: pageMeta.totalPages,
     };
}
