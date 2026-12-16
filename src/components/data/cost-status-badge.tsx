import { COST_STATUS_LABEL, type CostStatusValue } from "@/lib/validations/cost";
import { cn } from "@/lib/utils";

const STYLE: Record<CostStatusValue, string> = {
     LUNAS: "bg-emerald-100 text-emerald-700",
     UTANG: "bg-amber-100 text-amber-700",
};

export function CostStatusBadge({ status }: { status: CostStatusValue }) {
     return (
          <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", STYLE[status])}>
               {COST_STATUS_LABEL[status]}
          </span>
     );
}