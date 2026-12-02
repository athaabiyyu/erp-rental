import { cn } from "@/lib/utils";

export function StatusBadge({ active }: { active: boolean }) {
     return (
          <span
               className={cn(
                    "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium",
                    active ? "bg-emerald-100 text-emerald-700" : "bg-slate-200 text-slate-600",
               )}
          >
               {active ? "Aktif" : "Nonaktif"}
          </span>
     );
}