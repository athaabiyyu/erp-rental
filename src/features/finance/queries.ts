import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { dateToInputValue, parseDateInput } from "@/lib/date-input";
import { cashBalance, sortCashMovements, withRunningBalances, type CashMovement } from "@/lib/cash-calc";
import { buildPageMeta } from "@/lib/pagination";
import { getReceivableSummary } from "@/features/payments/queries";
import { EXPENSE_CATEGORIES } from "@/lib/validations/finance";
import type { FinanceLedgerParams } from "./params";

const activeInvoicePaymentWhere = {
     voidedAt: null,
     invoice: { is: { status: "TERBIT", deletedAt: null } },
} satisfies Prisma.PaymentWhereInput;

export type AccountSummaryRow = {
     id: string;
     name: string;
     type: "KAS" | "BANK";
     isActive: boolean;
     openingBalance: bigint;
     totalIn: bigint;
     totalOut: bigint;
     balance: bigint;
};

export type VendorDebtRow = {
     vendorId: string | null;
     vendorName: string;
     itemCount: number;
     amount: bigint;
};

export type ExpenseRow = {
     id: string;
     category: "OPERASIONAL" | "ADMINISTRASI" | "UTILITAS" | "PEMASARAN" | "PAJAK" | "TRANSPORTASI" | "LAINNYA";
     description: string;
     amount: string;
     expenseDate: string;
     bankAccountId: string;
     bankAccountName: string;
     notes: string;
};

export type TransferRow = {
     transferId: string;
     date: string;
     amount: string;
     fromBankAccountId: string;
     fromBankAccountName: string;
     toBankAccountId: string;
     toBankAccountName: string;
     notes: string;
};

export async function getFinanceOverview() {
     const [accounts, paymentTotals, costTotals, expenseTotals, transferTotals, debtGroups, receivable] = await Promise.all([
          db.bankAccount.findMany({
               orderBy: [{ type: "asc" }, { name: "asc" }],
               select: { id: true, name: true, type: true, isActive: true, openingBalance: true },
          }),
          db.payment.groupBy({
               by: ["bankAccountId"],
               where: activeInvoicePaymentWhere,
               _sum: { amount: true },
          }),
          db.costItem.groupBy({
               by: ["bankAccountId"],
               where: { status: "LUNAS", deletedAt: null, bankAccountId: { not: null }, paidDate: { not: null } },
               _sum: { amount: true },
          }),
          db.expense.groupBy({
               by: ["bankAccountId"],
               where: { deletedAt: null },
               _sum: { amount: true },
          }),
          db.cashTransaction.groupBy({
               by: ["bankAccountId", "direction"],
               where: { deletedAt: null },
               _sum: { amount: true },
          }),
          db.costItem.groupBy({
               by: ["vendorId"],
               where: { status: "UTANG", deletedAt: null },
               _sum: { amount: true },
               _count: { _all: true },
          }),
          getReceivableSummary(),
     ]);

     const paymentByAccount = new Map(paymentTotals.map((row) => [row.bankAccountId, row._sum.amount ?? BigInt(0)]));
     const costByAccount = new Map(
          costTotals
               .filter((row) => row.bankAccountId !== null)
               .map((row) => [row.bankAccountId as string, row._sum.amount ?? BigInt(0)]),
     );
     const expenseByAccount = new Map(expenseTotals.map((row) => [row.bankAccountId, row._sum.amount ?? BigInt(0)]));
     const transferInByAccount = new Map(
          transferTotals
               .filter((row) => row.direction === "MASUK")
               .map((row) => [row.bankAccountId, row._sum.amount ?? BigInt(0)]),
     );
     const transferOutByAccount = new Map(
          transferTotals
               .filter((row) => row.direction === "KELUAR")
               .map((row) => [row.bankAccountId, row._sum.amount ?? BigInt(0)]),
     );

     const accountRows: AccountSummaryRow[] = accounts.map((account) => {
          const totalIn = (paymentByAccount.get(account.id) ?? BigInt(0)) + (transferInByAccount.get(account.id) ?? BigInt(0));
          const totalOut =
               (costByAccount.get(account.id) ?? BigInt(0)) +
               (expenseByAccount.get(account.id) ?? BigInt(0)) +
               (transferOutByAccount.get(account.id) ?? BigInt(0));
          return { ...account, totalIn, totalOut, balance: cashBalance(account.openingBalance, totalIn, totalOut) };
     });

     const visibleAccounts = accountRows.filter(
          (account) =>
               account.isActive ||
               account.openingBalance !== BigInt(0) ||
               account.totalIn !== BigInt(0) ||
               account.totalOut !== BigInt(0),
     );

     const vendorIds = debtGroups.flatMap((group) => (group.vendorId ? [group.vendorId] : []));
     const vendors =
          vendorIds.length > 0
               ? await db.vendor.findMany({ where: { id: { in: vendorIds } }, select: { id: true, name: true } })
               : [];
     const vendorNames = new Map(vendors.map((vendor) => [vendor.id, vendor.name]));
     const vendorDebts: VendorDebtRow[] = debtGroups
          .map((group) => ({
               vendorId: group.vendorId,
               vendorName: group.vendorId ? (vendorNames.get(group.vendorId) ?? "Vendor tidak ditemukan") : "Tanpa vendor",
               itemCount: group._count._all,
               amount: group._sum.amount ?? BigInt(0),
          }))
          .sort((a, b) => (a.vendorName < b.vendorName ? -1 : a.vendorName > b.vendorName ? 1 : 0));
     const totalVendorDebt = vendorDebts.reduce((total, row) => total + row.amount, BigInt(0));
     const totalBalance = accountRows.reduce((total, row) => total + row.balance, BigInt(0));

     return { accounts: visibleAccounts, totalBalance, receivable, vendorDebts, totalVendorDebt };
}

export type LedgerRow = CashMovement & { balance: bigint };

export async function getAccountLedger(id: string, params: FinanceLedgerParams) {
     const account = await db.bankAccount.findUnique({
          where: { id },
          select: { id: true, name: true, type: true, isActive: true, openingBalance: true },
     });
     if (!account) return null;

     const useDateRange = params.rangeError === null;
     const fromDate = useDateRange && params.from ? parseDateInput(params.from) : null;
     const toDate = useDateRange && params.to ? parseDateInput(params.to) : null;
     const paymentDateFilter: Prisma.DateTimeFilter<"Payment"> = {};
     if (fromDate) paymentDateFilter.gte = fromDate;
     if (toDate) paymentDateFilter.lte = toDate;
     const costDateFilter: Prisma.DateTimeNullableFilter<"CostItem"> = { not: null };
     if (fromDate) costDateFilter.gte = fromDate;
     if (toDate) costDateFilter.lte = toDate;

     const paymentWhere: Prisma.PaymentWhereInput = {
          ...activeInvoicePaymentWhere,
          bankAccountId: id,
          ...(fromDate || toDate ? { paymentDate: paymentDateFilter } : {}),
     };
     const costWhere: Prisma.CostItemWhereInput = {
          status: "LUNAS",
          deletedAt: null,
          bankAccountId: id,
          ...(fromDate || toDate ? { paidDate: costDateFilter } : { paidDate: { not: null } }),
     };
     const expenseDateFilter: Prisma.DateTimeFilter<"Expense"> = {};
     if (fromDate) expenseDateFilter.gte = fromDate;
     if (toDate) expenseDateFilter.lte = toDate;
     const expenseWhere: Prisma.ExpenseWhereInput = {
          deletedAt: null,
          bankAccountId: id,
          ...(fromDate || toDate ? { expenseDate: expenseDateFilter } : {}),
     };
     const transferDateFilter: Prisma.DateTimeFilter<"CashTransaction"> = {};
     if (fromDate) transferDateFilter.gte = fromDate;
     if (toDate) transferDateFilter.lte = toDate;
     const transferWhere: Prisma.CashTransactionWhereInput = {
          deletedAt: null,
          bankAccountId: id,
          ...(fromDate || toDate ? { transactionDate: transferDateFilter } : {}),
     };

     const beforeFromPaymentWhere: Prisma.PaymentWhereInput | null = fromDate
          ? { ...activeInvoicePaymentWhere, bankAccountId: id, paymentDate: { lt: fromDate } }
          : null;
     const beforeFromCostWhere: Prisma.CostItemWhereInput | null = fromDate
          ? { status: "LUNAS", deletedAt: null, bankAccountId: id, paidDate: { lt: fromDate } }
          : null;
     const beforeFromExpenseWhere: Prisma.ExpenseWhereInput | null = fromDate
          ? { deletedAt: null, bankAccountId: id, expenseDate: { lt: fromDate } }
          : null;
     const beforeFromTransferWhere: Prisma.CashTransactionWhereInput | null = fromDate
          ? { deletedAt: null, bankAccountId: id, transactionDate: { lt: fromDate } }
          : null;

     const [paymentCount, costCount, expenseCount, transferCount] = await Promise.all([
          db.payment.count({ where: paymentWhere }),
          db.costItem.count({ where: costWhere }),
          db.expense.count({ where: expenseWhere }),
          db.cashTransaction.count({ where: transferWhere }),
     ]);
     const total = paymentCount + costCount + expenseCount + transferCount;
     const meta = buildPageMeta(total, params.page);
     const candidateCount = meta.skip + meta.take;

     const [
          payments,
          costs,
          expenses,
          transfers,
          currentPayments,
          currentCosts,
          currentExpenses,
          currentTransfers,
          beforeFromPayments,
          beforeFromCosts,
          beforeFromExpenses,
          beforeFromTransfers,
     ] = await Promise.all([
          db.payment.findMany({
               where: paymentWhere,
               orderBy: [{ paymentDate: "asc" }, { id: "asc" }],
               take: candidateCount,
               select: { id: true, paymentDate: true, amount: true, type: true, method: true, invoice: { select: { code: true } } },
          }),
          db.costItem.findMany({
               where: costWhere,
               orderBy: [{ paidDate: "asc" }, { id: "asc" }],
               take: candidateCount,
               select: { id: true, paidDate: true, amount: true, description: true, booking: { select: { code: true } } },
          }),
          db.expense.findMany({
               where: expenseWhere,
               orderBy: [{ expenseDate: "asc" }, { id: "asc" }],
               take: candidateCount,
               select: { id: true, expenseDate: true, amount: true, category: true, description: true },
          }),
          db.cashTransaction.findMany({
               where: transferWhere,
               orderBy: [{ transactionDate: "asc" }, { id: "asc" }],
               take: candidateCount,
               select: {
                    id: true,
                    transactionDate: true,
                    amount: true,
                    direction: true,
                    notes: true,
                    counterpartAccount: { select: { name: true } },
               },
          }),
          db.payment.aggregate({
               where: { ...activeInvoicePaymentWhere, bankAccountId: id },
               _sum: { amount: true },
          }),
          db.costItem.aggregate({
               where: { status: "LUNAS", deletedAt: null, bankAccountId: id, paidDate: { not: null } },
               _sum: { amount: true },
          }),
          db.expense.aggregate({ where: { deletedAt: null, bankAccountId: id }, _sum: { amount: true } }),
          db.cashTransaction.groupBy({
               by: ["direction"],
               where: { deletedAt: null, bankAccountId: id },
               _sum: { amount: true },
          }),
          beforeFromPaymentWhere
               ? db.payment.aggregate({ where: beforeFromPaymentWhere, _sum: { amount: true } })
               : Promise.resolve(null),
          beforeFromCostWhere
               ? db.costItem.aggregate({ where: beforeFromCostWhere, _sum: { amount: true } })
               : Promise.resolve(null),
          beforeFromExpenseWhere
               ? db.expense.aggregate({ where: beforeFromExpenseWhere, _sum: { amount: true } })
               : Promise.resolve(null),
          beforeFromTransferWhere
               ? db.cashTransaction.groupBy({
                      by: ["direction"],
                      where: beforeFromTransferWhere,
                      _sum: { amount: true },
                 })
               : Promise.resolve(null),
     ]);

     const paymentMovements: CashMovement[] = payments.map((payment) => ({
          id: `payment:${payment.id}`,
          date: dateToInputValue(payment.paymentDate),
          direction: "MASUK",
          amount: payment.amount,
          description: `Pembayaran ${payment.invoice.code} (${payment.type} · ${payment.method})`,
     }));
     const costMovements: CashMovement[] = costs.flatMap((cost) =>
          cost.paidDate
               ? [{
                      id: `cost:${cost.id}`,
                      date: dateToInputValue(cost.paidDate),
                      direction: "KELUAR" as const,
                      amount: cost.amount,
                      description: `Biaya ${cost.booking.code} — ${cost.description}`,
                 }]
               : [],
     );
     const expenseMovements: CashMovement[] = expenses.map((expense) => ({
          id: `expense:${expense.id}`,
          date: dateToInputValue(expense.expenseDate),
          direction: "KELUAR",
          amount: expense.amount,
          description: `Pengeluaran ${expense.category} — ${expense.description}`,
     }));
     const transferMovements: CashMovement[] = transfers.map((transfer) => ({
          id: `transfer:${transfer.id}`,
          date: dateToInputValue(transfer.transactionDate),
          direction: transfer.direction,
          amount: transfer.amount,
          description:
               transfer.direction === "KELUAR"
                    ? `Transfer ke ${transfer.counterpartAccount.name}${transfer.notes ? ` — ${transfer.notes}` : ""}`
                    : `Transfer dari ${transfer.counterpartAccount.name}${transfer.notes ? ` — ${transfer.notes}` : ""}`,
     }));
     const movements = sortCashMovements([...paymentMovements, ...costMovements, ...expenseMovements, ...transferMovements]);
     const transferTotal = (rows: typeof currentTransfers, direction: "MASUK" | "KELUAR") =>
          rows.find((row) => row.direction === direction)?._sum.amount ?? BigInt(0);
     const beforeTransferTotal = (direction: "MASUK" | "KELUAR") =>
          beforeFromTransfers?.find((row) => row.direction === direction)?._sum.amount ?? BigInt(0);
     const accountBalance =
          account.openingBalance +
          (currentPayments._sum.amount ?? BigInt(0)) +
          transferTotal(currentTransfers, "MASUK") -
          (currentCosts._sum.amount ?? BigInt(0)) -
          (currentExpenses._sum.amount ?? BigInt(0)) -
          transferTotal(currentTransfers, "KELUAR");
     const periodOpeningBalance =
          account.openingBalance +
          (beforeFromPayments?._sum.amount ?? BigInt(0)) -
          (beforeFromCosts?._sum.amount ?? BigInt(0)) -
          (beforeFromExpenses?._sum.amount ?? BigInt(0)) +
          beforeTransferTotal("MASUK") -
          beforeTransferTotal("KELUAR");
     const rows = withRunningBalances(periodOpeningBalance, movements).slice(meta.skip, meta.skip + meta.take);

     return {
          account,
          accountBalance,
          periodOpeningBalance,
          rows,
          total,
          page: meta.page,
          totalPages: meta.totalPages,
     };
}

export async function listExpenses({ q, page }: { q: string; page: number }) {
     const category = EXPENSE_CATEGORIES.find((value) => value === q.toUpperCase());
     const where: Prisma.ExpenseWhereInput = {
          deletedAt: null,
          ...(q
               ? {
                      OR: [
                           { description: { contains: q, mode: "insensitive" } },
                           ...(category ? [{ category }] : []),
                           { bankAccount: { is: { name: { contains: q, mode: "insensitive" } } } },
                      ],
                 }
               : {}),
     };
     const total = await db.expense.count({ where });
     const meta = buildPageMeta(total, page);
     const rows = await db.expense.findMany({
          where,
          include: { bankAccount: { select: { name: true } } },
          orderBy: [{ expenseDate: "desc" }, { createdAt: "desc" }],
          skip: meta.skip,
          take: meta.take,
     });
     const items: ExpenseRow[] = rows.map((row) => ({
          id: row.id,
          category: row.category,
          description: row.description,
          amount: row.amount.toString(),
          expenseDate: dateToInputValue(row.expenseDate),
          bankAccountId: row.bankAccountId,
          bankAccountName: row.bankAccount.name,
          notes: row.notes ?? "",
     }));
     return { items, total, page: meta.page, totalPages: meta.totalPages };
}

export async function listTransfers({ q, page }: { q: string; page: number }) {
     const where: Prisma.CashTransactionWhereInput = {
          deletedAt: null,
          direction: "KELUAR",
          ...(q
               ? {
                      OR: [
                           { notes: { contains: q, mode: "insensitive" } },
                           { bankAccount: { is: { name: { contains: q, mode: "insensitive" } } } },
                           { counterpartAccount: { is: { name: { contains: q, mode: "insensitive" } } } },
                      ],
                 }
               : {}),
     };
     const total = await db.cashTransaction.count({ where });
     const meta = buildPageMeta(total, page);
     const rows = await db.cashTransaction.findMany({
          where,
          include: {
               bankAccount: { select: { name: true } },
               counterpartAccount: { select: { name: true } },
          },
          orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
          skip: meta.skip,
          take: meta.take,
     });
     const items: TransferRow[] = rows.map((row) => ({
          transferId: row.transferId,
          date: dateToInputValue(row.transactionDate),
          amount: row.amount.toString(),
          fromBankAccountId: row.bankAccountId,
          fromBankAccountName: row.bankAccount.name,
          toBankAccountId: row.counterpartAccountId,
          toBankAccountName: row.counterpartAccount.name,
          notes: row.notes ?? "",
     }));
     return { items, total, page: meta.page, totalPages: meta.totalPages };
}
