import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { buildHref } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import {
     BOOKING_STATUSES,
     BOOKING_STATUS_LABEL,
     SERVICE_TYPES,
     SERVICE_TYPE_LABEL,
} from "@/lib/validations/booking";
import type { BookingListParams } from "./params";

function bookingHref(basePath: string, p: BookingListParams, override: Partial<BookingListParams>) {
     const m = { ...p, ...override };
     return buildHref(basePath, {
          q: m.q || undefined,
          status: m.status === "semua" ? undefined : m.status,
          service: m.service === "semua" ? undefined : m.service,
          page: m.page === 1 ? undefined : m.page,
     });
}

function Pills({
     options,
     current,
     hrefFor,
}: {
     options: { value: string; label: string }[];
     current: string;
     hrefFor: (value: string) => string;
}) {
     return (
          <div className="inline-flex max-w-full overflow-x-auto rounded-xl border bg-card p-1">
               {options.map((o) => (
                    <Link
                         key={o.value}
                         href={hrefFor(o.value)}
                         className={cn(
                              "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                              current === o.value ? "bg-accent" : "text-muted-foreground hover:text-foreground",
                         )}
                    >
                         {o.label}
                    </Link>
               ))}
          </div>
     );
}

export function BookingFilters({ basePath, params }: { basePath: string; params: BookingListParams }) {
     return (
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
               <Pills
                    current={params.service}
                    options={[
                         { value: "semua", label: "Semua layanan" },
                         ...SERVICE_TYPES.map((s) => ({ value: s, label: SERVICE_TYPE_LABEL[s] })),
                    ]}
                    hrefFor={(v) => bookingHref(basePath, params, { service: v as BookingListParams["service"], page: 1 })}
               />
               <Pills
                    current={params.status}
                    options={[
                         { value: "semua", label: "Semua status" },
                         ...BOOKING_STATUSES.map((s) => ({ value: s, label: BOOKING_STATUS_LABEL[s] })),
                    ]}
                    hrefFor={(v) => bookingHref(basePath, params, { status: v as BookingListParams["status"], page: 1 })}
               />
          </div>
     );
}

export function BookingPagination({
     basePath,
     params,
     page,
     totalPages,
     total,
}: {
     basePath: string;
     params: BookingListParams;
     page: number;
     totalPages: number;
     total: number;
}) {
     const linkClass = buttonVariants({ variant: "outline", size: "sm" });
     const disabledClass = cn(linkClass, "pointer-events-none opacity-50");

     return (
          <div className="flex items-center justify-between text-sm text-muted-foreground">
               <p>
                    {total} data · Halaman {page} dari {totalPages}
               </p>
               <div className="flex gap-2">
                    {page > 1 ? (
                         <Link href={bookingHref(basePath, params, { page: page - 1 })} className={linkClass}>
                              Sebelumnya
                         </Link>
                    ) : (
                         <span className={disabledClass}>Sebelumnya</span>
                    )}
                    {page < totalPages ? (
                         <Link href={bookingHref(basePath, params, { page: page + 1 })} className={linkClass}>
                              Berikutnya
                         </Link>
                    ) : (
                         <span className={disabledClass}>Berikutnya</span>
                    )}
               </div>
          </div>
     );
}