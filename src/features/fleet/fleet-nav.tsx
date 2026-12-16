import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { monthLabel, shiftMonth } from "@/lib/schedule-calc";
import { buildFleetHref, type FleetParams, type FleetView } from "./params";

const TABS: { view: FleetView; label: string }[] = [
     { view: "kendaraan", label: "Jadwal Kendaraan" },
     { view: "driver", label: "Jadwal Driver" },
     { view: "daftar", label: "Daftar Penugasan" },
     { view: "servis", label: "Servis" },
     { view: "pengingat", label: "Pengingat" },
];

export function FleetTabs({ params }: { params: FleetParams }) {
     return (
          <div className="flex flex-wrap gap-2">
               {TABS.map((t) => (
                    <Link
                         key={t.view}
                         href={buildFleetHref({ ...params, view: t.view, page: 1 })}
                         className={cn(buttonVariants({ variant: t.view === params.view ? undefined : "outline", size: "sm" }))}
                    >
                         {t.label}
                    </Link>
               ))}
          </div>
     );
}

export function MonthNav({ params }: { params: FleetParams }) {
     return (
          <div className="flex items-center justify-between border-b p-3">
               <Link
                    href={buildFleetHref({ ...params, month: shiftMonth(params.month, -1) })}
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
               >
                    <ChevronLeft className="h-4 w-4" />
                    Sebelumnya
               </Link>
               <span className="text-sm font-medium">{monthLabel(params.month)}</span>
               <Link
                    href={buildFleetHref({ ...params, month: shiftMonth(params.month, 1) })}
                    className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
               >
                    Berikutnya
                    <ChevronRight className="h-4 w-4" />
               </Link>
          </div>
     );
}

export function ListPager({ params, totalPages }: { params: FleetParams; totalPages: number }) {
     if (totalPages <= 1) return null;
     return (
          <div className="flex items-center justify-between border-t p-3 text-sm">
               <span className="text-muted-foreground">
                    Halaman {params.page} dari {totalPages}
               </span>
               <div className="flex gap-2">
                    {params.page > 1 && (
                         <Link
                              href={buildFleetHref({ ...params, page: params.page - 1 })}
                              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                         >
                              Sebelumnya
                         </Link>
                    )}
                    {params.page < totalPages && (
                         <Link
                              href={buildFleetHref({ ...params, page: params.page + 1 })}
                              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                         >
                              Berikutnya
                         </Link>
                    )}
               </div>
          </div>
     );
}