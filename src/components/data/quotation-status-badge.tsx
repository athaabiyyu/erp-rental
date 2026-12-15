import { QUOTATION_STATUS_LABEL, type QuotationStatusValue } from "@/lib/validations/quotation";

const STYLE: Record<QuotationStatusValue, string> = {
     DRAF: "bg-slate-100 text-slate-700",
     TERKIRIM: "bg-blue-100 text-blue-700",
     DISETUJUI: "bg-green-100 text-green-700",
     DITOLAK: "bg-red-100 text-red-700",
     KEDALUWARSA: "bg-amber-100 text-amber-800",
};

export function QuotationStatusBadge({ status }: { status: QuotationStatusValue }) {
     return (
          <span
               className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STYLE[status]}`}
          >
               {QUOTATION_STATUS_LABEL[status]}
          </span>
     );
}