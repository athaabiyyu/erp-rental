import { db } from "@/lib/db";
import type { InvoiceSheetInput } from "@/lib/invoice-sheet";
import { getCompanySetting } from "@/features/company-settings/queries";
import { quotationFullInclude } from "./queries";

/** Data satu quotation dalam bentuk yang sama dengan invoice, untuk PDF. Null bila tidak ada. */
export async function loadQuotationPdfInput(
     id: string,
): Promise<{ validUntil: Date; input: InvoiceSheetInput } | null> {
     const quotation = await db.quotation.findFirst({
          where: { id, deletedAt: null },
          include: {
               ...quotationFullInclude,
               booking: {
                    select: { customer: { select: { name: true, contactPerson: true, phone: true } } },
               },
          },
     });
     if (!quotation) return null;

     const company = await getCompanySetting();

     return {
          validUntil: quotation.validUntil,
          input: {
               code: quotation.code,
               invoiceDate: quotation.quotationDate,
               customerName: quotation.booking.customer.name,
               contactPerson: quotation.booking.customer.contactPerson,
               customerPhone: quotation.booking.customer.phone,
               notes: quotation.notes,
               discount: quotation.discount,
               downPayment: BigInt(0),
               tax: null,
               groups: quotation.groups.map((g) => ({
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
               banks: [],
          },
     };
}