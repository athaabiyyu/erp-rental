import { requireUser } from "@/lib/session";
import { addDaysToInput, todayJakartaInput } from "@/lib/date-input";
import type { QuotationFormValues } from "@/lib/validations/quotation";
import { getBookingOptions } from "@/features/quotations/queries";
import { QuotationForm } from "@/features/quotations/quotation-form";

export default async function NewQuotationPage({
     searchParams,
}: {
     searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
     await requireUser();
     const sp = await searchParams;
     const raw = sp.bookingId;
     const requestedId = typeof raw === "string" ? raw : "";

     const bookings = await getBookingOptions(requestedId || undefined);
     const selected = bookings.find((b) => b.id === requestedId);
     const today = todayJakartaInput();

     const initialValues: QuotationFormValues = {
          bookingId: selected?.id ?? "",
          quotationDate: today,
          validUntil: addDaysToInput(today, 14),
          discount: "0",
          notes: "",
          groups: [
               {
                    periodStart: selected?.startDate ?? "",
                    periodEnd: selected?.endDate ?? "",
                    serviceName: "",
                    route: selected?.destination ?? "",
                    items: [{ description: "", qty: "1", unitPrice: "" }],
               },
          ],
     };

     return (
          <div className="space-y-4">
               <h1 className="text-xl font-semibold">Tambah Quotation</h1>
               <QuotationForm initialValues={initialValues} bookings={bookings} />
          </div>
     );
}