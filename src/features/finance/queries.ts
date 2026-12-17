import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { dateToInputValue, parseDateInput } from "@/lib/date-input";
import { cashBalance, sortCashMovements, withRunningBalances, type CashMovement } from "@/lib/cash-calc";
import { buildPageMeta } from "@/lib/pagination";
import { getReceivableSummary } from "@/features/payments/queries";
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

export async function getFinanceOverview() {
     const [accounts, paymentTotals, costTotals, debtGroups, receivable] = await Promise.all([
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

     const accountRows: AccountSummaryRow[] = accounts.map((account) => {
          const totalIn = paymentByAccount.get(account.id) ?? BigInt(0);
          const totalOut = costByAccount.get(account.id) ?? BigInt(0);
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

     const beforeFromPaymentWhere: Prisma.PaymentWhereInput | null = fromDate
          ? { ...activeInvoicePaymentWhere, bankAccountId: id, paymentDate: { lt: fromDate } }
          : null;
     const beforeFromCostWhere: Prisma.CostItemWhereInput | null = fromDate
          ? { status: "LUNAS", deletedAt: null, bankAccountId: id, paidDate: { lt: fromDate } }
          : null;

     const [paymentCount, costCount] = await Promise.all([
          db.payment.count({ where: paymentWhere }),
          db.costItem.count({ where: costWhere }),
     ]);
     const total = paymentCount + costCount;
     const meta = buildPageMeta(total, params.page);
     const candidateCount = meta.skip + meta.take;

     const [
          payments,
          costs,
          currentPayments,
          currentCosts,
          beforeFromPayments,
          beforeFromCosts,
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
          db.payment.aggregate({
               where: { ...activeInvoicePaymentWhere, bankAccountId: id },
               _sum: { amount: true },
          }),
          db.costItem.aggregate({
               where: { status: "LUNAS", deletedAt: null, bankAccountId: id, paidDate: { not: null } },
               _sum: { amount: true },
          }),
          beforeFromPaymentWhere
               ? db.payment.aggregate({ where: beforeFromPaymentWhere, _sum: { amount: true } })
               : Promise.resolve(null),
          beforeFromCostWhere
               ? db.costItem.aggregate({ where: beforeFromCostWhere, _sum: { amount: true } })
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
     const movements = sortCashMovements([...paymentMovements, ...costMovements]);
     const accountBalance =
          account.openingBalance + (currentPayments._sum.amount ?? BigInt(0)) - (currentCosts._sum.amount ?? BigInt(0));
     const periodOpeningBalance =
          account.openingBalance +
          (beforeFromPayments?._sum.amount ?? BigInt(0)) -
          (beforeFromCosts?._sum.amount ?? BigInt(0));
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
