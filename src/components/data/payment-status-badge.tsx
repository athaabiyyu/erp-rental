import { cn } from "@/lib/utils";
import { PAYMENT_STATUS_LABEL, type PaymentStatusValue } from "@/lib/payment-calc";

const STYLES: Record<PaymentStatusValue, string> = {
     BELUM_BAYAR: "bg-gray-100 text-gray-700",
     SEBAGIAN: "bg-amber-100 text-amber-800",
     LUNAS: "bg-green-100 text-green-800",
     JATUH_TEMPO: "bg-red-100 text-red-800",
};

export function PaymentStatusBadge({ status }: { status: PaymentStatusValue }) {
     return (
          <span
               className={cn(
                    "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium",
                    STYLES[status],
               )}
          >
               {PAYMENT_STATUS_LABEL[status]}
          </span>
     );
}