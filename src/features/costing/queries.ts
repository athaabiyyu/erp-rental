import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { buildPageMeta } from "@/lib/pagination";
import { calcInvoiceTotals } from "@/lib/invoice-calc";
import { quotationSubtotal } from "@/lib/quotation-calc";
import { grossProfit, marginBp, revenueFromTotals, sumAmounts } from "@/lib/cost-calc";
import { dateToInputValue } from "@/lib/date-input";
import { bigintToInputString } from "@/lib/money";
import type { CostCategoryValue, CostStatusValue } from "@/lib/validations/cost";

type InvoiceForRevenue = {
     discount: bigint;
     taxEnabled: boolean;
     taxRateBp: number | null;
     taxMode: "DITAMBAH" | "TERMASUK" | null;
     groups: { items: { qty: number; unitPrice: bigint }[] }[];
};

/** Pendapatan satu invoice untuk margin (tanpa PPN, definisi ada di cost-calc.ts). */
function invoiceRevenue(inv: InvoiceForRevenue): bigint {
     const subtotal = quotationSubtotal(
          inv.groups.map((g) => ({ items: g.items.map((i) => ({ qty: i.qty, unitPrice: i.unitPrice })) })),
     );
     const tax =
          inv.taxEnabled && inv.taxRateBp !== null && inv.taxMode
               ? { rateBp: inv.taxRateBp, mode: inv.taxMode }
               : null;
     return revenueFromTotals(calcInvoiceTotals(subtotal, inv.discount, tax));
}

const invoiceRevenueInclude = {
     where: { status: "TERBIT", deletedAt: null },
     include: { groups: { include: { items: true } } },
} satisfies Prisma.Booking$invoicesArgs;

export async function listCostingBookings({ q, page }: { q: string; page: number }) {
     const where: Prisma.BookingWhereInput = {
          deletedAt: null,
          ...(q
               ? {
                    OR: [
                         { code: { contains: q, mode: "insensitive" } },
                         { destination: { contains: q, mode: "insensitive" } },
                         { customer: { name: { contains: q, mode: "insensitive" } } },
                    ],
               }
               : {}),
     };

     const total = await db.booking.count({ where });
     const meta = buildPageMeta(total, page);
     const bookings = await db.booking.findMany({
          where,
          include: {
               customer: { select: { name: true } },
               invoices: invoiceRevenueInclude,
               costItems: { where: { deletedAt: null }, select: { amount: true } },
          },
          orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
          skip: meta.skip,
          take: meta.take,
     });

     const items = bookings.map((b) => {
          const revenue = b.invoices.reduce((s, inv) => s + invoiceRevenue(inv), BigInt(0));
          const cost = sumAmounts(b.costItems);
          const profit = grossProfit(revenue, cost);
          return {
               id: b.id,
               code: b.code,
               customerName: b.customer.name,
               serviceType: b.serviceType,
               status: b.status,
               destination: b.destination,
               revenue,
               cost,
               profit,
               marginBp: marginBp(profit, revenue),
               invoiceCount: b.invoices.length,
          };
     });

     return { items, total, page: meta.page, totalPages: meta.totalPages };
}

export type CostingBookingRow = Awaited<ReturnType<typeof listCostingBookings>>["items"][number];

/** Baris biaya yang aman dikirim ke komponen client (semua teks). */
export type CostRow = {
     id: string;
     category: CostCategoryValue;
     description: string;
     amount: string;
     costDate: string;
     dueDate: string;
     vendorId: string;
     vendorName: string;
     status: CostStatusValue;
     paidDate: string;
     bankAccountId: string;
     bankName: string;
     notes: string;
};

export async function getBookingCosting(id: string) {
     const booking = await db.booking.findFirst({
          where: { id, deletedAt: null },
          include: {
               customer: { select: { name: true } },
               invoices: { ...invoiceRevenueInclude, include: { groups: { include: { items: true } } } },
               costItems: {
                    where: { deletedAt: null },
                    include: { vendor: { select: { name: true } }, bankAccount: { select: { name: true } } },
                    orderBy: [{ costDate: "desc" }, { createdAt: "desc" }],
               },
          },
     });
     if (!booking) return null;

     const revenue = booking.invoices.reduce((s, inv) => s + invoiceRevenue(inv), BigInt(0));
     const cost = sumAmounts(booking.costItems);
     const profit = grossProfit(revenue, cost);
     const unpaid = sumAmounts(booking.costItems.filter((c) => c.status === "UTANG"));

     const items: CostRow[] = booking.costItems.map((c) => ({
          id: c.id,
          category: c.category,
          description: c.description,
          amount: bigintToInputString(c.amount),
          costDate: dateToInputValue(c.costDate),
          dueDate: dateToInputValue(c.dueDate),
          vendorId: c.vendorId ?? "",
          vendorName: c.vendor?.name ?? "",
          status: c.status,
          paidDate: dateToInputValue(c.paidDate),
          bankAccountId: c.bankAccountId ?? "",
          bankName: c.bankAccount?.name ?? "",
          notes: c.notes ?? "",
     }));

     return {
          booking: {
               id: booking.id,
               code: booking.code,
               customerName: booking.customer.name,
               destination: booking.destination,
          },
          invoiceCodes: booking.invoices.map((i) => i.code),
          summary: { revenue, cost, profit, marginBp: marginBp(profit, revenue), unpaid },
          items,
     };
}

export type VendorOption = { id: string; name: string };

/** Vendor aktif untuk dropdown biaya. */
export async function getCostVendorOptions(): Promise<VendorOption[]> {
     return db.vendor.findMany({
          where: { isActive: true },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
     });
}