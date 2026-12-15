import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/session";
import { dateToInputValue } from "@/lib/date-input";
import { bigintToInputString } from "@/lib/money";
import type { QuotationFormValues } from "@/lib/validations/quotation";
import { getBookingOptions, getQuotationForEdit } from "@/features/quotations/queries";
import { QuotationForm } from "@/features/quotations/quotation-form";

export default async function EditQuotationPage({ params }: { params: Promise<{ id: string }> }) {
     await requireUser();
     const { id } = await params;

     const quotation = await getQuotationForEdit(id);
     if (!quotation) notFound();
     if (quotation.status !== "DRAF") redirect("/invoices/quotations");

     const bookings = await getBookingOptions(quotation.bookingId);

     const initialValues: QuotationFormValues = {
          bookingId: quotation.bookingId,
          quotationDate: dateToInputValue(quotation.quotationDate),
          validUntil: dateToInputValue(quotation.validUntil),
          discount: bigintToInputString(quotation.discount),
          notes: quotation.notes ?? "",
          groups: quotation.groups.map((g) => ({
               periodStart: dateToInputValue(g.periodStart),
               periodEnd: dateToInputValue(g.periodEnd),
               serviceName: g.serviceName,
               route: g.route ?? "",
               items: g.items.map((i) => ({
                    description: i.description,
                    qty: String(i.qty),
                    unitPrice: bigintToInputString(i.unitPrice),
               })),
          })),
     };

     return (
          <div className="space-y-4">
               <h1 className="text-xl font-semibold">Ubah Quotation {quotation.code}</h1>
               <QuotationForm initialValues={initialValues} quotationId={quotation.id} bookings={bookings} />
          </div>
     );
}