"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ListFilter } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { buildHref } from "@/lib/pagination";
import { cn } from "@/lib/utils";
import { SERVICE_TYPES, SERVICE_TYPE_LABEL } from "@/lib/validations/booking";
import type { BookingListParams } from "./params";

function bookingHref(basePath: string, p: BookingListParams, override: Partial<BookingListParams>) {
     const m = { ...p, ...override };
     return buildHref(basePath, {
          q: m.q || undefined,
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
          <div className="scrollbar-none inline-flex max-w-full overflow-x-auto rounded-xl border bg-card p-1">
               {options.map((o) => (
                    <Link
                         key={o.value}
                         href={hrefFor(o.value)}
                         className={cn(
                              "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                              current === o.value
                                   ? "bg-accent text-accent-foreground"
                                   : "text-muted-foreground hover:text-foreground",
                         )}
                    >
                         {o.label}
                    </Link>
               ))}
          </div>
     );
}

type FilterOption = { value: string; label: string };

function MobileFilterMenu({
     id,
     label,
     current,
     options,
     hrefFor,
     open,
     onToggle,
     onSelect,
}: {
     id: string;
     label: string;
     current: string;
     options: FilterOption[];
     hrefFor: (value: string) => string;
     open: boolean;
     onToggle: () => void;
     onSelect: () => void;
}) {
     const selectedLabel = options.find((option) => option.value === current)?.label ?? label;
     const isFiltered = current !== "semua";

     return (
          <div className="relative">
               <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className={cn(
                         "h-9 max-w-full px-1 hover:bg-transparent",
                         isFiltered && "text-primary underline decoration-primary underline-offset-4",
                    )}
                    aria-expanded={open}
                    aria-haspopup="true"
                    aria-controls={open ? id : undefined}
                    onClick={onToggle}
               >
                    <ListFilter className="h-4 w-4 shrink-0" />
                    <span className="max-w-32 truncate">{isFiltered ? selectedLabel : label}</span>
                    <ChevronDown className={cn("h-4 w-4 shrink-0 transition-transform", open && "rotate-180")} />
               </Button>
               {open && (
                    <div
                         id={id}
                         className="absolute left-0 top-full z-30 mt-1 min-w-48 rounded-xl border bg-card p-1.5 shadow-lg"
                    >
                         {options.map((option) => (
                              <Link
                                   key={option.value}
                                   href={hrefFor(option.value)}
                                   onClick={onSelect}
                                   aria-current={current === option.value ? "page" : undefined}
                                   className={cn(
                                        "block rounded-lg px-3 py-2 text-sm transition-colors hover:bg-accent",
                                        current === option.value
                                             ? "font-semibold text-primary underline decoration-primary underline-offset-4"
                                             : "text-muted-foreground",
                                   )}
                              >
                                   {option.label}
                              </Link>
                         ))}
                    </div>
               )}
          </div>
     );
}

function MobileServiceFilter({
     basePath,
     params,
     options,
}: {
     basePath: string;
     params: BookingListParams;
     options: FilterOption[];
}) {
     const [filterOpen, setFilterOpen] = useState(false);
     const filterRef = useRef<HTMLDivElement>(null);

     useEffect(() => {
          if (!filterOpen) return;

          const closeOnOutsideClick = (event: PointerEvent) => {
               if (event.target instanceof Node && !filterRef.current?.contains(event.target)) {
                    setFilterOpen(false);
               }
          };
          const closeOnEscape = (event: KeyboardEvent) => {
               if (event.key === "Escape") setFilterOpen(false);
          };

          document.addEventListener("pointerdown", closeOnOutsideClick);
          document.addEventListener("keydown", closeOnEscape);
          return () => {
               document.removeEventListener("pointerdown", closeOnOutsideClick);
               document.removeEventListener("keydown", closeOnEscape);
          };
     }, [filterOpen]);

     return (
          <div ref={filterRef}>
               <MobileFilterMenu
                    id="mobile-booking-service-menu"
                    label="Filter"
                    current={params.service}
                    options={options}
                    hrefFor={(value) =>
                         bookingHref(basePath, params, {
                              service: value as BookingListParams["service"],
                              page: 1,
                         })
                    }
                    open={filterOpen}
                    onToggle={() => setFilterOpen((open) => !open)}
                    onSelect={() => setFilterOpen(false)}
               />
          </div>
     );
}

export function BookingFilters({
     basePath,
     params,
     mode,
}: {
     basePath: string;
     params: BookingListParams;
     mode: "desktop" | "mobile";
}) {
     const options = [
          { value: "semua", label: "Semua" },
          ...SERVICE_TYPES.map((service) => ({ value: service, label: SERVICE_TYPE_LABEL[service] })),
     ];

     if (mode === "mobile") {
          return <MobileServiceFilter basePath={basePath} params={params} options={options} />;
     }

     return (
          <Pills
               current={params.service}
               options={options}
               hrefFor={(value) =>
                    bookingHref(basePath, params, {
                         service: value as BookingListParams["service"],
                         page: 1,
                    })
               }
          />
     );
}

export function BookingPagination({
     basePath,
     params,
     page,
     totalPages,
}: {
     basePath: string;
     params: BookingListParams;
     page: number;
     totalPages: number;
}) {
     const linkClass = buttonVariants({ variant: "outline", size: "sm" });
     const disabledClass = cn(linkClass, "pointer-events-none opacity-50");

     return (
          <div className="grid grid-cols-3 items-center gap-2 text-xs text-muted-foreground sm:text-sm">
               {page > 1 ? (
                    <Link
                         href={bookingHref(basePath, params, { page: page - 1 })}
                         className={cn(linkClass, "h-8 justify-self-start px-2 sm:h-9 sm:px-3")}
                    >
                         <span className="hidden sm:inline">Sebelumnya</span>
                         <span className="sm:hidden">‹ Previous</span>
                    </Link>
               ) : (
                    <span className={cn(disabledClass, "h-8 justify-self-start px-2 sm:h-9 sm:px-3")}>
                         <span className="hidden sm:inline">Sebelumnya</span>
                         <span className="sm:hidden">‹ Previous</span>
                    </span>
               )}
               <span className="justify-self-center tabular-nums">{page} / {totalPages}</span>
               {page < totalPages ? (
                    <Link
                         href={bookingHref(basePath, params, { page: page + 1 })}
                         className={cn(linkClass, "h-8 justify-self-end px-2 sm:h-9 sm:px-3")}
                    >
                         <span className="hidden sm:inline">Berikutnya</span>
                         <span className="sm:hidden">Next ›</span>
                    </Link>
               ) : (
                    <span className={cn(disabledClass, "h-8 justify-self-end px-2 sm:h-9 sm:px-3")}>
                         <span className="hidden sm:inline">Berikutnya</span>
                         <span className="sm:hidden">Next ›</span>
                    </span>
               )}
          </div>
     );
}