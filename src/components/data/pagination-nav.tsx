import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { buildHref, type StatusFilterValue } from "@/lib/pagination";
import { cn } from "@/lib/utils";

export function PaginationNav({
     basePath,
     page,
     totalPages,
     total,
     q,
     status,
}: {
     basePath: string;
     page: number;
     totalPages: number;
     total: number;
     q: string;
     status: StatusFilterValue;
}) {
     const href = (target: number) =>
          buildHref(basePath, {
               q: q || undefined,
               status: status === "aktif" ? undefined : status,
               page: target === 1 ? undefined : target,
          });

     const linkClass = buttonVariants({ variant: "outline", size: "sm" });
     const disabledClass = cn(linkClass, "pointer-events-none opacity-50");

     return (
          <div className="flex items-center justify-between text-sm text-muted-foreground">
               <p>
                    {total} data · Halaman {page} dari {totalPages}
               </p>
               <div className="flex gap-2">
                    {page > 1 ? (
                         <Link href={href(page - 1)} className={linkClass}>
                              Sebelumnya
                         </Link>
                    ) : (
                         <span className={disabledClass}>Sebelumnya</span>
                    )}
                    {page < totalPages ? (
                         <Link href={href(page + 1)} className={linkClass}>
                              Berikutnya
                         </Link>
                    ) : (
                         <span className={disabledClass}>Berikutnya</span>
                    )}
               </div>
          </div>
     );
}