import type { Prisma, QuotationStatus, ServiceType } from "@prisma/client";
import { db } from "@/lib/db";
import { dateToInputValue } from "@/lib/date-input";
import { buildPageMeta } from "@/lib/pagination";
import { quotationSubtotal, quotationTotal } from "@/lib/quotation-calc";
import type { QuotationListParams } from "./params";

export const quotationFullInclude = {
     groups: {
          orderBy: { sortOrder: "asc" },
          include: { items: { orderBy: { sortOrder: "asc" } } },
     },
} satisfies Prisma.QuotationInclude;

export type QuotationFull = Prisma.QuotationGetPayload<{ include: typeof quotationFullInclude }>;

export type QuotationRow = {
     id: string;
     code: string;
     status: QuotationStatus;
     quotationDate: Date;
     validUntil: Date;
     total: bigint;
     subtotal: bigint;
     discount: bigint;
     hasActiveInvoice: boolean;
     bookingCode: string;
     customerName: string;
     serviceType: ServiceType;
};

export async function listQuotations(params: QuotationListParams) {
     const where: Prisma.QuotationWhereInput = { deletedAt: null };

     if (params.status !== "semua") where.status = params.status;
     if (params.service !== "semua") where.booking = { serviceType: params.service };
     if (params.q) {
          where.OR = [
               { code: { contains: params.q, mode: "insensitive" } },
               { booking: { code: { contains: params.q, mode: "insensitive" } } },
               { booking: { customer: { name: { contains: params.q, mode: "insensitive" } } } },
          ];
     }

     const total = await db.quotation.count({ where });
     const meta = buildPageMeta(total, params.page);

     const rows = await db.quotation.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip: meta.skip,
          take: meta.take,
          include: {
               booking: {
                    select: { code: true, serviceType: true, customer: { select: { name: true } } },
               },
               groups: { select: { items: { select: { qty: true, unitPrice: true } } } },
               invoices: { where: { status: "TERBIT", deletedAt: null }, select: { id: true } },
          },
     });

     const items: QuotationRow[] = rows.map((q) => ({
          id: q.id,
          code: q.code,
          status: q.status,
          quotationDate: q.quotationDate,
          validUntil: q.validUntil,
          subtotal: quotationSubtotal(q.groups),
          discount: q.discount,
          hasActiveInvoice: q.invoices.length > 0,
          total: quotationTotal(quotationSubtotal(q.groups), q.discount),
          bookingCode: q.booking.code,
          customerName: q.booking.customer.name,
          serviceType: q.booking.serviceType,
     }));

     return { items, total, page: meta.page, totalPages: meta.totalPages };
}

export async function getQuotationForEdit(id: string) {
     return db.quotation.findFirst({
          where: { id, deletedAt: null },
          include: quotationFullInclude,
     });
}

export type BookingOption = {
     id: string;
     label: string;
     startDate: string;
     endDate: string;
     destination: string;
};

/** Booking aktif (tidak dihapus, tidak dibatalkan), 300 terbaru, plus booking tertentu bila diminta. */
export async function getBookingOptions(includeId?: string): Promise<BookingOption[]> {
     const select = {
          id: true,
          code: true,
          startDate: true,
          endDate: true,
          destination: true,
          customer: { select: { name: true } },
     } satisfies Prisma.BookingSelect;

     const rows = await db.booking.findMany({
          where: { deletedAt: null, status: { not: "DIBATALKAN" } },
          orderBy: { createdAt: "desc" },
          take: 300,
          select,
     });

     if (includeId && !rows.some((r) => r.id === includeId)) {
          const extra = await db.booking.findFirst({ where: { id: includeId, deletedAt: null }, select });
          if (extra) rows.unshift(extra);
     }

     return rows.map((b) => ({
          id: b.id,
          label: `${b.code} · ${b.customer.name} · ${b.destination}`,
          startDate: dateToInputValue(b.startDate),
          endDate: dateToInputValue(b.endDate),
          destination: b.destination,
     }));
}