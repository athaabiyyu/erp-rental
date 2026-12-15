import Link from "next/link";
import { SERVICE_FILTER_LABEL, SERVICE_VALUES } from "@/features/quotations/params";
import { cn } from "@/lib/utils";
import { INVOICE_STATUSES, INVOICE_STATUS_LABEL } from "@/lib/validations/invoice";
import { buildInvoiceHref, type InvoiceListParams } from "./params";

function Pill({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
     return (
          <Link
               href={href}
               className={cn(
                    "whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    active ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
               )}
          >
               {children}
          </Link>
     );
}

export function InvoiceNav({
     params,
     page,
     totalPages,
     total,
}: {
     params: InvoiceListParams;
     page: number;
     totalPages: number;
     total: number;
}) {
     return (
          <div className="space-y-3">
               <div className="flex gap-2 overflow-x-auto pb-1">
                    <Pill href={buildInvoiceHref({ ...params, status: "semua", page: 1 })} active={params.status === "semua"}>
                         Semua status
                    </Pill>
                    {INVOICE_STATUSES.map((s) => (
                         <Pill key={s} href={buildInvoiceHref({ ...params, status: s, page: 1 })} active={params.status === s}>
                              {INVOICE_STATUS_LABEL[s]}
                         </Pill>
                    ))}
               </div>
               <div className="flex gap-2 overflow-x-auto pb-1">
                    {(["semua", ...SERVICE_VALUES] as const).map((s) => (
                         <Pill key={s} href={buildInvoiceHref({ ...params, service: s, page: 1 })} active={params.service === s}>
                              {SERVICE_FILTER_LABEL[s]}
                         </Pill>
                    ))}
               </div>
               <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>
                         {total} invoice
                         {totalPages > 1 && ` · Halaman ${page} dari ${totalPages}`}
                    </span>
                    {totalPages > 1 && (
                         <div className="flex gap-2">
                              {page > 1 && (
                                   <Link className="underline" href={buildInvoiceHref({ ...params, page: page - 1 })}>
                                        Sebelumnya
                                   </Link>
                              )}
                              {page < totalPages && (
                                   <Link className="underline" href={buildInvoiceHref({ ...params, page: page + 1 })}>
                                        Berikutnya
                                   </Link>
                              )}
                         </div>
                    )}
               </div>
          </div>
     );
}