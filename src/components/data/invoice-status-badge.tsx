import { INVOICE_STATUS_LABEL, type InvoiceStatusValue } from "@/lib/validations/invoice";

const STYLE: Record<InvoiceStatusValue, string> = {
     TERBIT: "bg-blue-100 text-blue-700",
     VOID: "bg-red-100 text-red-700",
};

export function InvoiceStatusBadge({ status }: { status: InvoiceStatusValue }) {
     return (
          <span
               className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STYLE[status]}`}
          >
               {INVOICE_STATUS_LABEL[status]}
          </span>
     );
}