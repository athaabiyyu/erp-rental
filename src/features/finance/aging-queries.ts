import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { dateToInputValue, todayJakartaInput } from "@/lib/date-input";
import { buildPageMeta } from "@/lib/pagination";
import { agingBucket, overdueDays, type AgingBucket } from "@/lib/aging-calc";
import { remainingAmount, totalPaid } from "@/lib/payment-calc";
import { totalsOfInvoice } from "@/lib/invoice-calc";
import type { FinanceListParams } from "./params";

export type AgingRow = {
     id: string;
     reference: string;
     partyName: string;
     description: string;
     issueDate: string;
     dueDate: string | null;
     amount: bigint;
     bucket: AgingBucket;
     daysOverdue: number | null;
     href: string;
};

export type AgingSummary = {
     bucket: AgingBucket;
     count: number;
     amount: bigint;
};

const agingBuckets: AgingBucket[] = ["BELUM_JATUH_TEMPO", "1_30", "31_60", "61_90", "LEBIH_90", "TANPA_TANGGAL"];

export async function listPayables(params: FinanceListParams) {
     const today = todayJakartaInput();
     const where: Prisma.CostItemWhereInput = {
          status: "UTANG",
          deletedAt: null,
          ...(params.q
               ? {
                      OR: [
                           { description: { contains: params.q, mode: "insensitive" } },
                           { vendor: { is: { name: { contains: params.q, mode: "insensitive" } } } },
                           { booking: { is: { code: { contains: params.q, mode: "insensitive" } } } },
                           { booking: { is: { customer: { is: { name: { contains: params.q, mode: "insensitive" } } } } } },
                      ],
                 }
               : {}),
     };

     const [total, grouped] = await Promise.all([
          db.costItem.count({ where }),
          db.costItem.groupBy({
               by: ["dueDate"],
               where,
               _sum: { amount: true },
               _count: { _all: true },
          }),
     ]);
     const meta = buildPageMeta(total, params.page);
     const rows = await db.costItem.findMany({
          where,
          include: {
               vendor: { select: { name: true } },
               booking: { select: { code: true, customer: { select: { name: true } } } },
          },
          orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { costDate: "asc" }, { id: "asc" }],
          skip: meta.skip,
          take: meta.take,
     });

     const summaries = new Map<AgingBucket, AgingSummary>(
          agingBuckets.map((bucket) => [bucket, { bucket, count: 0, amount: BigInt(0) }]),
     );
     for (const group of grouped) {
          const dueDate = group.dueDate ? dateToInputValue(group.dueDate) : null;
          const bucket = agingBucket(dueDate, today);
          const summary = summaries.get(bucket)!;
          summary.count += group._count._all;
          summary.amount += group._sum.amount ?? BigInt(0);
     }

     const items: AgingRow[] = rows.map((row) => {
          const dueDate = row.dueDate ? dateToInputValue(row.dueDate) : null;
          return {
               id: row.id,
               reference: row.booking.code,
               partyName: row.vendor?.name ?? "Tanpa vendor",
               description: row.description,
               issueDate: dateToInputValue(row.costDate),
               dueDate,
               amount: row.amount,
               bucket: agingBucket(dueDate, today),
               daysOverdue: overdueDays(dueDate, today),
               href: `/costing/${row.bookingId}`,
          };
     });

     return {
          items,
          total,
          page: meta.page,
          totalPages: meta.totalPages,
          summary: agingBuckets.map((bucket) => summaries.get(bucket)!),
          totalAmount: grouped.reduce((sum, group) => sum + (group._sum.amount ?? BigInt(0)), BigInt(0)),
     };
}

const invoiceAgingInclude = {
     groups: { select: { items: { select: { qty: true, unitPrice: true } } } },
     booking: { select: { code: true, customer: { select: { name: true } } } },
     payments: { where: { voidedAt: null }, select: { amount: true } },
} satisfies Prisma.InvoiceInclude;

export async function listReceivables(params: FinanceListParams) {
     const today = todayJakartaInput();
     const where: Prisma.InvoiceWhereInput = {
          status: "TERBIT",
          deletedAt: null,
          ...(params.q
               ? {
                      OR: [
                           { code: { contains: params.q, mode: "insensitive" } },
                           { booking: { is: { code: { contains: params.q, mode: "insensitive" } } } },
                           { booking: { is: { customer: { is: { name: { contains: params.q, mode: "insensitive" } } } } } },
                      ],
                 }
               : {}),
     };
     const invoices = await db.invoice.findMany({
          where,
          include: invoiceAgingInclude,
          orderBy: [{ dueDate: "asc" }, { invoiceDate: "asc" }, { id: "asc" }],
     });
     const items: AgingRow[] = [];
     for (const invoice of invoices) {
          const total = totalsOfInvoice(invoice).total;
          const outstanding = remainingAmount(total, totalPaid(invoice.payments));
          if (outstanding === BigInt(0)) continue;
          const dueDate = dateToInputValue(invoice.dueDate);
          items.push({
               id: invoice.id,
               reference: invoice.code,
               partyName: invoice.booking.customer.name,
               description: invoice.booking.code,
               issueDate: dateToInputValue(invoice.invoiceDate),
               dueDate,
               amount: outstanding,
               bucket: agingBucket(dueDate, today),
               daysOverdue: overdueDays(dueDate, today),
               href: `/invoices/invoices?q=${encodeURIComponent(invoice.code)}`,
          });
     }

     const meta = buildPageMeta(items.length, params.page);
     const summaryMap = new Map<AgingBucket, AgingSummary>(
          agingBuckets.map((bucket) => [bucket, { bucket, count: 0, amount: BigInt(0) }]),
     );
     for (const item of items) {
          const summary = summaryMap.get(item.bucket)!;
          summary.count += 1;
          summary.amount += item.amount;
     }
     return {
          items: items.slice(meta.skip, meta.skip + meta.take),
          total: items.length,
          page: meta.page,
          totalPages: meta.totalPages,
          summary: agingBuckets.map((bucket) => summaryMap.get(bucket)!),
          totalAmount: items.reduce((sum, item) => sum + item.amount, BigInt(0)),
     };
}
