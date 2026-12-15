import type { InvoiceStatus, Prisma, ServiceType } from "@prisma/client";
import { db } from "@/lib/db";
import { buildPageMeta } from "@/lib/pagination";
import { dateToInputValue, todayJakartaInput } from "@/lib/date-input";
import { formatRupiah, formatTanggalMurni } from "@/lib/format";
import { totalsOfInvoice } from "@/lib/invoice-calc";
import { paymentStatus, remainingAmount, totalPaid, type PaymentStatusValue } from "@/lib/payment-calc";
import { PAYMENT_METHOD_LABEL, PAYMENT_TYPE_LABEL } from "@/lib/validations/payment";
import type { PaymentRow } from "@/features/payments/types";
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
     paid: bigint;
     remaining: bigint;
     payStatus: PaymentStatusValue | null;
     activePaymentCount: number;
     payments: PaymentRow[];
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
               payments: {
                    orderBy: { createdAt: "asc" },
                    include: { bankAccount: { select: { name: true } } },
               },
          },
     });

     const today = todayJakartaInput();

     const items: InvoiceRow[] = rows.map((inv) => {
          const invoiceTotal = totalsOfInvoice(inv).total;
          const activePayments = inv.payments.filter((p) => p.voidedAt === null);
          const paid = totalPaid(activePayments);
          const isIssued = inv.status === "TERBIT";

          return {
               id: inv.id,
               code: inv.code,
               status: inv.status,
               invoiceDate: inv.invoiceDate,
               dueDate: inv.dueDate,
               total: invoiceTotal,
               paid,
               remaining: remainingAmount(invoiceTotal, paid),
               payStatus: isIssued
                    ? paymentStatus({
                         total: invoiceTotal,
                         paid,
                         dueDate: dateToInputValue(inv.dueDate),
                         today,
                    })
                    : null,
               activePaymentCount: activePayments.length,
               payments: inv.payments.map((p) => ({
                    id: p.id,
                    dateLabel: formatTanggalMurni(p.paymentDate),
                    amountLabel: formatRupiah(p.amount),
                    typeLabel: PAYMENT_TYPE_LABEL[p.type],
                    methodLabel: PAYMENT_METHOD_LABEL[p.method],
                    bankName: p.bankAccount.name,
                    notes: p.notes,
                    isVoided: p.voidedAt !== null,
                    voidReason: p.voidReason,
               })),
               taxLabel:
                    inv.taxEnabled && inv.taxRateBp !== null
                         ? `PPN ${formatRate(inv.taxRateBp)}% (${inv.taxMode === "TERMASUK" ? "termasuk" : "ditambah"})`
                         : null,
               voidReason: inv.voidReason,
               bookingCode: inv.booking.code,
               customerName: inv.booking.customer.name,
               serviceType: inv.booking.serviceType,
               quotationCode: inv.quotation?.code ?? null,
          };
     });

     return { items, total, page: meta.page, totalPages: meta.totalPages };
}