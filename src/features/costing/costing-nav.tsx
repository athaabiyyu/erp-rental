import Link from "next/link";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";

function href(q: string, page: number) {
     const p = new URLSearchParams();
     if (q) p.set("q", q);
     if (page > 1) p.set("page", String(page));
     const s = p.toString();
     return s ? `/costing?${s}` : "/costing";
}

export function CostingNav({ q, page, totalPages }: { q: string; page: number; totalPages: number }) {
     if (totalPages <= 1) return null;
     return (
          <div className="flex items-center justify-between border-t p-3 text-sm">
               <span className="text-muted-foreground">
                    Halaman {page} dari {totalPages}
               </span>
               <div className="flex gap-2">
                    {page > 1 && (
                         <Link href={href(q, page - 1)} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                              Sebelumnya
                         </Link>
                    )}
                    {page < totalPages && (
                         <Link href={href(q, page + 1)} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                              Berikutnya
                         </Link>
                    )}
               </div>
          </div>
     );
}