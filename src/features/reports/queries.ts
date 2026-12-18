import type { Prisma } from "@prisma/client";
import { getReminders } from "@/features/fleet/service-queries";
import { getFinanceOverview } from "@/features/finance/queries";
import { grossProfit, marginBp, revenueFromTotals, sumAmounts } from "@/lib/cost-calc";
import { addDaysToInput, dateToInputValue, parseDateInput, todayJakartaInput } from "@/lib/date-input";
import { calcInvoiceTotals } from "@/lib/invoice-calc";
import { remainingAmount, totalPaid } from "@/lib/payment-calc";
import { quotationSubtotal } from "@/lib/quotation-calc";
import { daysBetween } from "@/lib/reminder-calc";
import { COST_CATEGORY_LABEL } from "@/lib/validations/cost";
import { EXPENSE_CATEGORY_LABEL } from "@/lib/validations/finance";
import { SERVICE_TYPE_LABEL, type ServiceTypeValue } from "@/lib/validations/booking";
import { db } from "@/lib/db";
import { buildRevenueExpenseBuckets, sumAmountsInRange, type DateAmount } from "./report-calc";
import type { ReportPeriod } from "./params";

export const REPORT_TYPES = [
  "profit-loss",
  "booking-costing",
  "service-revenue",
  "expense-category",
  "vehicle-performance",
  "cashflow-account",
] as const;
export type ReportType = (typeof REPORT_TYPES)[number];
export function isReportType(value: string): value is ReportType {
  return REPORT_TYPES.some((type) => type === value);
}
export type ReportCell = string | number | bigint | null;
export type ReportColumnFormat = "text" | "date" | "money" | "count" | "percent";
export type ReportDataset = {
  type: ReportType;
  title: string;
  subtitle: string;
  columns: { label: string; format: ReportColumnFormat }[];
  rows: ReportCell[][];
};

const REPORT_TITLES: Record<ReportType, string> = {
  "profit-loss": "Laba Rugi",
  "booking-costing": "HPP & Margin per Booking",
  "service-revenue": "Pendapatan per Jenis Layanan",
  "expense-category": "Pengeluaran per Kategori",
  "vehicle-performance": "Performa Kendaraan",
  "cashflow-account": "Arus Kas per Rekening",
};

const activeInvoiceWhere = {
  status: "TERBIT",
  deletedAt: null,
} satisfies Prisma.InvoiceWhereInput;

const activeInvoicePaymentWhere = {
  voidedAt: null,
  invoice: { is: activeInvoiceWhere },
} satisfies Prisma.PaymentWhereInput;

type InvoiceForRevenue = {
  discount: bigint;
  taxEnabled: boolean;
  taxRateBp: number | null;
  taxMode: "DITAMBAH" | "TERMASUK" | null;
  groups: { items: { qty: number; unitPrice: bigint }[] }[];
};

function invoiceRevenue(invoice: InvoiceForRevenue): bigint {
  const subtotal = quotationSubtotal(
    invoice.groups.map((group) => ({ items: group.items.map((item) => ({ qty: item.qty, unitPrice: item.unitPrice })) })),
  );
  const tax =
    invoice.taxEnabled && invoice.taxRateBp !== null && invoice.taxMode !== null
      ? { rateBp: invoice.taxRateBp, mode: invoice.taxMode }
      : null;
  const totals = calcInvoiceTotals(subtotal, invoice.discount, tax);
  return revenueFromTotals(totals);
}

function dateBounds(period: ReportPeriod) {
  const from = parseDateInput(period.from);
  const to = parseDateInput(period.to);
  if (!from || !to || period.from > period.to) {
    throw new Error("Periode laporan tidak valid.");
  }
  return { from, to };
}

type RevenueRow = DateAmount & { serviceType: ServiceTypeValue };
type ActivityRows = {
  revenue: RevenueRow[];
  hpp: DateAmount[];
  operatingExpenses: DateAmount[];
};

async function getFinancialActivity(period: ReportPeriod): Promise<ActivityRows> {
  const { from, to } = dateBounds(period);
  const [invoices, costs, expenses] = await Promise.all([
    db.invoice.findMany({
      where: { ...activeInvoiceWhere, invoiceDate: { gte: from, lte: to } },
      select: {
        invoiceDate: true,
        discount: true,
        taxEnabled: true,
        taxRateBp: true,
        taxMode: true,
        groups: { select: { items: { select: { qty: true, unitPrice: true } } } },
        booking: { select: { serviceType: true } },
      },
    }),
    db.costItem.findMany({
      where: { deletedAt: null, costDate: { gte: from, lte: to } },
      select: { costDate: true, amount: true },
    }),
    db.expense.findMany({
      where: { deletedAt: null, expenseDate: { gte: from, lte: to } },
      select: { expenseDate: true, amount: true },
    }),
  ]);

  return {
    revenue: invoices.map((invoice) => ({
      date: dateToInputValue(invoice.invoiceDate),
      amount: invoiceRevenue(invoice),
      serviceType: invoice.booking.serviceType,
    })),
    hpp: costs.map((cost) => ({ date: dateToInputValue(cost.costDate), amount: cost.amount })),
    operatingExpenses: expenses.map((expense) => ({
      date: dateToInputValue(expense.expenseDate),
      amount: expense.amount,
    })),
  };
}

function weekStart(today: string): string {
  const day = new Date(`${today}T00:00:00.000Z`).getUTCDay();
  return addDaysToInput(today, -((day + 6) % 7));
}

export async function getDashboardData(chartPeriod: ReportPeriod) {
  const today = todayJakartaInput();
  const monthStart = `${today.slice(0, 7)}-01`;
  const activityStart = [chartPeriod.from, weekStart(today), monthStart].sort()[0];
  const activityEnd = chartPeriod.to > today ? chartPeriod.to : today;
  const [activity, finance, reminders, activeBookings, dueInvoices] = await Promise.all([
    getFinancialActivity({ from: activityStart, to: activityEnd }),
    getFinanceOverview(),
    getReminders(),
    db.booking.count({
      where: {
        deletedAt: null,
        status: { in: ["BARU", "DIKONFIRMASI", "BERJALAN"] },
      },
    }),
    getDueInvoices(today),
  ]);

  const dayRevenue = sumAmountsInRange(activity.revenue, today, today);
  const weekRevenue = sumAmountsInRange(activity.revenue, weekStart(today), today);
  const monthRevenue = sumAmountsInRange(activity.revenue, monthStart, today);
  const monthHpp = sumAmountsInRange(activity.hpp, monthStart, today);
  const monthOperatingExpenses = sumAmountsInRange(activity.operatingExpenses, monthStart, today);
  const grossProfitThisMonth = grossProfit(monthRevenue, monthHpp);
  const netProfitThisMonth = grossProfit(grossProfitThisMonth, monthOperatingExpenses);

  return {
    today,
    finance,
    reminders,
    activeBookings,
    dueInvoices,
    metrics: {
      dayRevenue,
      weekRevenue,
      monthRevenue,
      monthHpp,
      monthOperatingExpenses,
      monthTotalExpenses: monthHpp + monthOperatingExpenses,
      grossProfitThisMonth,
      netProfitThisMonth,
    },
    chart: buildRevenueExpenseBuckets(
      activity.revenue,
      activity.hpp,
      activity.operatingExpenses,
      chartPeriod.from,
      chartPeriod.to,
    ),
  };
}

export type DueInvoice = {
  id: string;
  code: string;
  customerName: string;
  dueDate: string;
  outstanding: bigint;
};

async function getDueInvoices(today: string): Promise<DueInvoice[]> {
  const dueDate = parseDateInput(today);
  if (!dueDate) throw new Error("Tanggal hari ini tidak valid.");

  const invoices = await db.invoice.findMany({
    where: { ...activeInvoiceWhere, dueDate: { lte: dueDate } },
    select: {
      id: true,
      code: true,
      dueDate: true,
      discount: true,
      taxEnabled: true,
      taxRateBp: true,
      taxMode: true,
      groups: { select: { items: { select: { qty: true, unitPrice: true } } } },
      payments: { where: { voidedAt: null }, select: { amount: true } },
      booking: { select: { customer: { select: { name: true } } } },
    },
    orderBy: [{ dueDate: "asc" }, { invoiceDate: "asc" }],
  });

  return invoices
    .map((invoice) => {
      const total = calcInvoiceTotals(
        quotationSubtotal(
          invoice.groups.map((group) => ({
            items: group.items.map((item) => ({ qty: item.qty, unitPrice: item.unitPrice })),
          })),
        ),
        invoice.discount,
        invoice.taxEnabled && invoice.taxRateBp !== null && invoice.taxMode !== null
          ? { rateBp: invoice.taxRateBp, mode: invoice.taxMode }
          : null,
      ).total;
      return {
        id: invoice.id,
        code: invoice.code,
        customerName: invoice.booking.customer.name,
        dueDate: dateToInputValue(invoice.dueDate),
        outstanding: remainingAmount(total, totalPaid(invoice.payments)),
      };
    })
    .filter((invoice) => invoice.outstanding > BigInt(0))
    .slice(0, 8);
}

function dataset(
  type: ReportType,
  columns: ReportDataset["columns"],
  rows: ReportCell[][],
  subtitle: string,
): ReportDataset {
  return { type, title: REPORT_TITLES[type], subtitle, columns, rows };
}

function periodSubtitle(period: ReportPeriod): string {
  return `Periode ${period.from} s.d. ${period.to}`;
}

function sum(rows: DateAmount[]): bigint {
  return rows.reduce((total, row) => total + row.amount, BigInt(0));
}

function serviceTypeLabel(value: ServiceTypeValue): string {
  return SERVICE_TYPE_LABEL[value];
}

async function getProfitLoss(period: ReportPeriod): Promise<ReportDataset> {
  const activity = await getFinancialActivity(period);
  const revenue = sum(activity.revenue);
  const hpp = sum(activity.hpp);
  const operatingExpenses = sum(activity.operatingExpenses);
  const gross = grossProfit(revenue, hpp);
  const net = grossProfit(gross, operatingExpenses);
  const rows: ReportCell[][] = [
    ["Omzet (di luar PPN)", revenue],
    ["HPP", hpp],
    ["Laba kotor", gross],
    ["Pengeluaran operasional", operatingExpenses],
    ["Laba bersih", net],
  ];
  return dataset(
    "profit-loss",
    [
      { label: "Komponen", format: "text" },
      { label: "Jumlah", format: "money" },
    ],
    rows,
    `${periodSubtitle(period)}. Omzet menurut tanggal invoice; HPP menurut tanggal biaya; pengeluaran operasional menurut tanggal pengeluaran.`,
  );
}

async function getBookingCosting(period: ReportPeriod): Promise<ReportDataset> {
  const { from, to } = dateBounds(period);
  const bookings = await db.booking.findMany({
    where: { deletedAt: null, startDate: { gte: from, lte: to } },
    select: {
      code: true,
      startDate: true,
      serviceType: true,
      customer: { select: { name: true } },
      invoices: {
        where: activeInvoiceWhere,
        select: {
          discount: true,
          taxEnabled: true,
          taxRateBp: true,
          taxMode: true,
          groups: { select: { items: { select: { qty: true, unitPrice: true } } } },
        },
      },
      costItems: { where: { deletedAt: null }, select: { amount: true, status: true } },
    },
    orderBy: [{ startDate: "desc" }, { code: "asc" }],
  });

  const rows = bookings.map((booking): ReportCell[] => {
    const revenue = booking.invoices.reduce((total, invoice) => total + invoiceRevenue(invoice), BigInt(0));
    const hpp = sumAmounts(booking.costItems);
    const profit = grossProfit(revenue, hpp);
    const margin = marginBp(profit, revenue);
    const unpaid = booking.costItems
      .filter((item) => item.status === "UTANG")
      .reduce((total, item) => total + item.amount, BigInt(0));
    return [
      booking.code,
      booking.customer.name,
      serviceTypeLabel(booking.serviceType),
      dateToInputValue(booking.startDate),
      revenue,
      hpp,
      profit,
      margin === null ? "-" : `${(margin / 100).toFixed(2)}%`,
      unpaid,
    ];
  });

  return dataset(
    "booking-costing",
    [
      { label: "Kode booking", format: "text" },
      { label: "Pelanggan", format: "text" },
      { label: "Jenis layanan", format: "text" },
      { label: "Mulai", format: "date" },
      { label: "Pendapatan", format: "money" },
      { label: "HPP", format: "money" },
      { label: "Laba kotor", format: "money" },
      { label: "Margin", format: "text" },
      { label: "Utang vendor", format: "money" },
    ],
    rows,
    `${periodSubtitle(period)}. Periode memilih booking berdasarkan tanggal mulai; pendapatan dan biaya mengikuti ringkasan seluruh booking seperti halaman Biaya & HPP.`,
  );
}

async function getServiceRevenue(period: ReportPeriod): Promise<ReportDataset> {
  const activity = await getFinancialActivity(period);
  const groups = new Map<string, { count: number; amount: bigint }>();
  for (const invoice of activity.revenue) {
    const label = serviceTypeLabel(invoice.serviceType);
    const group = groups.get(label) ?? { count: 0, amount: BigInt(0) };
    group.count += 1;
    group.amount += invoice.amount;
    groups.set(label, group);
  }
  const rows = [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, group]): ReportCell[] => [label, group.count, group.amount]);

  return dataset(
    "service-revenue",
    [
      { label: "Jenis layanan", format: "text" },
      { label: "Jumlah invoice", format: "count" },
      { label: "Pendapatan (di luar PPN)", format: "money" },
    ],
    rows,
    `${periodSubtitle(period)}. Hanya invoice TERBIT aktif yang dihitung menurut tanggal invoice.`,
  );
}

async function getExpenseCategories(period: ReportPeriod): Promise<ReportDataset> {
  const { from, to } = dateBounds(period);
  const [costItems, expenses] = await Promise.all([
    db.costItem.findMany({
      where: { deletedAt: null, costDate: { gte: from, lte: to } },
      select: { category: true, amount: true },
    }),
    db.expense.findMany({
      where: { deletedAt: null, expenseDate: { gte: from, lte: to } },
      select: { category: true, amount: true },
    }),
  ]);

  const groups = new Map<string, { type: string; category: string; count: number; amount: bigint }>();
  for (const item of costItems) {
    const category = COST_CATEGORY_LABEL[item.category];
    const key = `HPP:${item.category}`;
    const group = groups.get(key) ?? { type: "HPP", category, count: 0, amount: BigInt(0) };
    group.count += 1;
    group.amount += item.amount;
    groups.set(key, group);
  }
  for (const expense of expenses) {
    const category = EXPENSE_CATEGORY_LABEL[expense.category];
    const key = `Operasional:${expense.category}`;
    const group = groups.get(key) ?? { type: "Operasional", category, count: 0, amount: BigInt(0) };
    group.count += 1;
    group.amount += expense.amount;
    groups.set(key, group);
  }

  const rows = [...groups.values()]
    .sort((a, b) => a.type.localeCompare(b.type) || a.category.localeCompare(b.category))
    .map((group): ReportCell[] => [group.type, group.category, group.count, group.amount]);
  return dataset(
    "expense-category",
    [
      { label: "Jenis biaya", format: "text" },
      { label: "Kategori", format: "text" },
      { label: "Jumlah transaksi", format: "count" },
      { label: "Jumlah", format: "money" },
    ],
    rows,
    `${periodSubtitle(period)}. HPP dikelompokkan terpisah dari pengeluaran operasional.`,
  );
}

async function getVehiclePerformance(period: ReportPeriod): Promise<ReportDataset> {
  const { from, to } = dateBounds(period);
  const assignments = await db.vehicleAssignment.findMany({
    where: {
      deletedAt: null,
      vehicleId: { not: null },
      booking: { deletedAt: null, status: { not: "DIBATALKAN" } },
      startDate: { lte: to },
      endDate: { gte: from },
    },
    select: {
      vehicleId: true,
      startDate: true,
      endDate: true,
      bookingId: true,
      vehicle: { select: { plate: true, model: true } },
    },
  });

  const groups = new Map<string, { plate: string; model: string; bookings: Set<string>; days: number }>();
  for (const assignment of assignments) {
    if (!assignment.vehicleId || !assignment.vehicle) continue;
    const group = groups.get(assignment.vehicleId) ?? {
      plate: assignment.vehicle.plate,
      model: assignment.vehicle.model,
      bookings: new Set<string>(),
      days: 0,
    };
    group.bookings.add(assignment.bookingId);
    const start = dateToInputValue(assignment.startDate) < period.from ? period.from : dateToInputValue(assignment.startDate);
    const end = dateToInputValue(assignment.endDate) > period.to ? period.to : dateToInputValue(assignment.endDate);
    group.days += daysBetween(start, end) + 1;
    groups.set(assignment.vehicleId, group);
  }

  const rows = [...groups.values()]
    .sort((a, b) => b.days - a.days || a.plate.localeCompare(b.plate))
    .map((group): ReportCell[] => [group.plate, group.model, group.bookings.size, group.days]);
  return dataset(
    "vehicle-performance",
    [
      { label: "Plat", format: "text" },
      { label: "Kendaraan", format: "text" },
      { label: "Jumlah booking", format: "count" },
      { label: "Hari penugasan", format: "count" },
    ],
    rows,
    `${periodSubtitle(period)}. Hari dihitung inklusif pada bagian penugasan yang beririsan dengan periode; omzet tidak dialokasikan per kendaraan.`,
  );
}

type AccountAmountGroup = { bankAccountId: string | null; _sum: { amount: bigint | null } };
type TransferAmountGroup = AccountAmountGroup & { direction: "MASUK" | "KELUAR" };

function indexAmounts(groups: AccountAmountGroup[]): Map<string, bigint> {
  return new Map(
    groups.flatMap((group) =>
      group.bankAccountId ? [[group.bankAccountId, group._sum.amount ?? BigInt(0)] as const] : [],
    ),
  );
}

function indexTransfers(groups: TransferAmountGroup[]): Map<string, { in: bigint; out: bigint }> {
  const result = new Map<string, { in: bigint; out: bigint }>();
  for (const group of groups) {
    if (!group.bankAccountId) continue;
    const value = result.get(group.bankAccountId) ?? { in: BigInt(0), out: BigInt(0) };
    if (group.direction === "MASUK") value.in += group._sum.amount ?? BigInt(0);
    else value.out += group._sum.amount ?? BigInt(0);
    result.set(group.bankAccountId, value);
  }
  return result;
}

async function getCashflowAccounts(period: ReportPeriod): Promise<ReportDataset> {
  const { from, to } = dateBounds(period);
  const before = { lt: from };
  const range = { gte: from, lte: to };
  const [accounts, paymentsBefore, costsBefore, expensesBefore, transfersBefore, paymentsRange, costsRange, expensesRange, transfersRange] =
    await Promise.all([
      db.bankAccount.findMany({
        select: { id: true, name: true, type: true, openingBalance: true },
        orderBy: [{ type: "asc" }, { name: "asc" }],
      }),
      db.payment.groupBy({
        by: ["bankAccountId"],
        where: { ...activeInvoicePaymentWhere, paymentDate: before },
        _sum: { amount: true },
      }),
      db.costItem.groupBy({
        by: ["bankAccountId"],
        where: { status: "LUNAS", deletedAt: null, bankAccountId: { not: null }, paidDate: before },
        _sum: { amount: true },
      }),
      db.expense.groupBy({
        by: ["bankAccountId"],
        where: { deletedAt: null, expenseDate: before },
        _sum: { amount: true },
      }),
      db.cashTransaction.groupBy({
        by: ["bankAccountId", "direction"],
        where: { deletedAt: null, transactionDate: before },
        _sum: { amount: true },
      }),
      db.payment.groupBy({
        by: ["bankAccountId"],
        where: { ...activeInvoicePaymentWhere, paymentDate: range },
        _sum: { amount: true },
      }),
      db.costItem.groupBy({
        by: ["bankAccountId"],
        where: { status: "LUNAS", deletedAt: null, bankAccountId: { not: null }, paidDate: range },
        _sum: { amount: true },
      }),
      db.expense.groupBy({
        by: ["bankAccountId"],
        where: { deletedAt: null, expenseDate: range },
        _sum: { amount: true },
      }),
      db.cashTransaction.groupBy({
        by: ["bankAccountId", "direction"],
        where: { deletedAt: null, transactionDate: range },
        _sum: { amount: true },
      }),
    ]);

  const paymentsBeforeByAccount = indexAmounts(paymentsBefore);
  const costsBeforeByAccount = indexAmounts(costsBefore);
  const expensesBeforeByAccount = indexAmounts(expensesBefore);
  const transfersBeforeByAccount = indexTransfers(transfersBefore);
  const paymentsByAccount = indexAmounts(paymentsRange);
  const costsByAccount = indexAmounts(costsRange);
  const expensesByAccount = indexAmounts(expensesRange);
  const transfersByAccount = indexTransfers(transfersRange);

  const rows = accounts.map((account): ReportCell[] => {
    const beforeTransfers = transfersBeforeByAccount.get(account.id) ?? { in: BigInt(0), out: BigInt(0) };
    const currentTransfers = transfersByAccount.get(account.id) ?? { in: BigInt(0), out: BigInt(0) };
    const openingBalance =
      account.openingBalance +
      (paymentsBeforeByAccount.get(account.id) ?? BigInt(0)) +
      beforeTransfers.in -
      (costsBeforeByAccount.get(account.id) ?? BigInt(0)) -
      (expensesBeforeByAccount.get(account.id) ?? BigInt(0)) -
      beforeTransfers.out;
    const inflows = (paymentsByAccount.get(account.id) ?? BigInt(0)) + currentTransfers.in;
    const outflows =
      (costsByAccount.get(account.id) ?? BigInt(0)) +
      (expensesByAccount.get(account.id) ?? BigInt(0)) +
      currentTransfers.out;
    return [
      account.name,
      account.type === "KAS" ? "Kas" : "Bank",
      openingBalance,
      inflows,
      outflows,
      openingBalance + inflows - outflows,
    ];
  });

  return dataset(
    "cashflow-account",
    [
      { label: "Rekening", format: "text" },
      { label: "Jenis", format: "text" },
      { label: "Saldo awal periode", format: "money" },
      { label: "Kas masuk", format: "money" },
      { label: "Kas keluar", format: "money" },
      { label: "Saldo akhir", format: "money" },
    ],
    rows,
    `${periodSubtitle(period)}. Transfer antar rekening masuk/keluar dihitung per rekening; biaya booking baru dihitung saat lunas.`,
  );
}

export async function getReportDataset(type: ReportType, period: ReportPeriod): Promise<ReportDataset> {
  switch (type) {
    case "profit-loss":
      return getProfitLoss(period);
    case "booking-costing":
      return getBookingCosting(period);
    case "service-revenue":
      return getServiceRevenue(period);
    case "expense-category":
      return getExpenseCategories(period);
    case "vehicle-performance":
      return getVehiclePerformance(period);
    case "cashflow-account":
      return getCashflowAccounts(period);
  }
}
