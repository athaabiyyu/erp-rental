import type { InvoiceStatus } from "@prisma/client";
import { db } from "@/lib/db";
import type { InvoiceSheetInput } from "@/lib/invoice-sheet";
import { getCompanySetting } from "@/features/company-settings/queries";

/** Kumpulkan semua data yang dibutuhkan lembar Excel satu invoice. Null bila tidak ada. */
export async function loadInvoiceSheetInput(
     id: string,
): Promise<{ status: InvoiceStatus; input: InvoiceSheetInput } | null> {
     const invoice = await db.invoice.findFirst({
          where: { id, deletedAt: null },
          include: {
               groups: {
                    orderBy: { sortOrder: "asc" },
                    include: { items: { orderBy: { sortOrder: "asc" } } },
               },
               booking: {
                    select: { customer: { select: { name: true, contactPerson: true, phone: true } } },
               },
               payments: { where: { voidedAt: null, type: "DP" }, select: { amount: true } },
          },
     });
     if (!invoice) return null;

     const [company, banks] = await Promise.all([
          getCompanySetting(),
          db.bankAccount.findMany({
               where: { isActive: true, showOnInvoice: true, type: "BANK" },
               orderBy: { createdAt: "asc" },
          }),
     ]);

     const tax =
          invoice.taxEnabled && invoice.taxRateBp !== null && invoice.taxMode !== null
               ? { rateBp: invoice.taxRateBp, mode: invoice.taxMode }
               : null;

     return {
          status: invoice.status,
          input: {
               code: invoice.code,
               invoiceDate: invoice.invoiceDate,
               customerName: invoice.booking.customer.name,
               contactPerson: invoice.booking.customer.contactPerson,
               customerPhone: invoice.booking.customer.phone,
               notes: invoice.notes,
               discount: invoice.discount,
               downPayment: invoice.payments.reduce((sum, p) => sum + p.amount, BigInt(0)),
               tax,
               groups: invoice.groups.map((g) => ({
                    periodStart: g.periodStart,
                    periodEnd: g.periodEnd,
                    serviceName: g.serviceName,
                    route: g.route,
                    items: g.items.map((i) => ({
                         description: i.description,
                         qty: i.qty,
                         unitPrice: i.unitPrice,
                    })),
               })),
               company: {
                    name: company.name,
                    address: company.address,
                    phone: company.phone,
                    email: company.email,
                    instagram: company.instagram,
                    website: company.website,
                    invoiceMakerName: company.invoiceMakerName,
                    invoiceMakerTitle: company.invoiceMakerTitle,
               },
               banks: banks.map((b) => ({
                    name: b.name,
                    bankName: b.bankName,
                    accountNumber: b.accountNumber,
                    accountHolder: b.accountHolder,
               })),
          },
     };
}