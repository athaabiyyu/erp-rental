import Link from "next/link";
import { buildHref, type StatusFilterValue } from "@/lib/pagination";
import { cn } from "@/lib/utils";

const options: { value: StatusFilterValue; label: string }[] = [
     { value: "aktif", label: "Aktif" },
     { value: "nonaktif", label: "Nonaktif" },
     { value: "semua", label: "Semua" },
];

export function StatusFilter({
     basePath,
     status,
     q,
}: {
     basePath: string;
     status: StatusFilterValue;
     q: string;
}) {
     return (
          <div className="inline-flex rounded-xl border bg-card p-1">
               {options.map((option) => (
                    <Link
                         key={option.value}
                         href={buildHref(basePath, {
                              q: q || undefined,
                              status: option.value === "aktif" ? undefined : option.value,
                         })}
                         className={cn(
                              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                              status === option.value ? "bg-accent" : "text-muted-foreground hover:text-foreground",
                         )}
                    >
                         {option.label}
                    </Link>
               ))}
          </div>
     );
}