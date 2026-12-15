import type { InvoiceStatus, Prisma, ServiceType } from "@prisma/client";
import { db } from "@/lib/db";
import { buildPageMeta } from "@/lib/pagination";
import { totalsOfInvoice } from "@/lib/invoice-calc";
import type { InvoiceListParams } from "./params";

export const invoiceFullInclude = {
     groups: {
          orderBy: { sortOrder: "asc" },
          include: { items: { orderBy: { sortOrder: "asc" } } },
     },
} satisfies Prisma.InvoiceInclude;

export type InvoiceFull = Prisma.InvoiceGetPayload<{ include: typeof invoiceFullInclude }>;

export type InvoiceRow = {
     id: string;
     code: string;
     status: InvoiceStatus;
     invoiceDate: Date;
     dueDate: Date;
     total: bigint;
     taxLabel: string | null;
     voidReason: string | null;
     bookingCode: string;
     customerName: string;
     serviceType: ServiceType;
     quotationCode: string | null;
};

function formatRate(bp: number): string {
     return (bp / 100).toString().replace(".", ",");
}

export async function listInvoices(params: InvoiceListParams) {
     const where: Prisma.InvoiceWhereInput = { deletedAt: null };

     if (params.status !== "semua") where.status = params.status;
     if (params.service !== "semua") where.booking = { serviceType: params.service };
     if (params.q) {
          where.OR = [
               { code: { contains: params.q, mode: "insensitive" } },
               { quotation: { code: { contains: params.q, mode: "insensitive" } } },
               { booking: { code: { contains: params.q, mode: "insensitive" } } },
               { booking: { customer: { name: { contains: params.q, mode: "insensitive" } } } },
          ];
     }

     const total = await db.invoice.count({ where });
     const meta = buildPageMeta(total, params.page);

     const rows = await db.invoice.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip: meta.skip,
          take: meta.take,
          include: {
               booking: {
                    select: { code: true, serviceType: true, customer: { select: { name: true } } },
               },
               quotation: { select: { code: true } },
               groups: { select: { items: { select: { qty: true, unitPrice: true } } } },
          },
     });

     const items: InvoiceRow[] = rows.map((inv) => ({
          id: inv.id,
          code: inv.code,
          status: inv.status,
          invoiceDate: inv.invoiceDate,
          dueDate: inv.dueDate,
          total: totalsOfInvoice(inv).total,
          taxLabel:
               inv.taxEnabled && inv.taxRateBp !== null
                    ? `PPN ${formatRate(inv.taxRateBp)}% (${inv.taxMode === "TERMASUK" ? "termasuk" : "ditambah"})`
                    : null,
          voidReason: inv.voidReason,
          bookingCode: inv.booking.code,
          customerName: inv.booking.customer.name,
          serviceType: inv.booking.serviceType,
          quotationCode: inv.quotation?.code ?? null,
     }));

     return { items, total, page: meta.page, totalPages: meta.totalPages };
}