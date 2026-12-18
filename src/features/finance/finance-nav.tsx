import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { buildHref } from "@/lib/pagination";
import { cn } from "@/lib/utils";

export function FinanceDateFilter({
     accountId,
     from,
     to,
     rangeError,
}: {
     accountId: string;
     from: string;
     to: string;
     rangeError: string | null;
}) {
     return (
          <form action={`/finance/${accountId}`} method="get" className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-end">
               <div className="grid flex-1 gap-3 sm:grid-cols-2">
                    <label className="grid gap-1 text-sm font-medium">
                         Dari tanggal
                         <Input type="date" name="from" defaultValue={from} />
                    </label>
                    <label className="grid gap-1 text-sm font-medium">
                         Sampai tanggal
                         <Input type="date" name="to" defaultValue={to} />
                    </label>
               </div>
               <div className="flex gap-2">
                    <Button type="submit" size="sm">Terapkan</Button>
                    <Link href={`/finance/${accountId}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
                         Reset
                    </Link>
               </div>
               {rangeError && <p className="text-sm text-destructive sm:basis-full">{rangeError}</p>}
          </form>
     );
}

export function FinancePagination({
     accountId,
     from,
     to,
     page,
     totalPages,
     total,
}: {
     accountId: string;
     from: string;
     to: string;
     page: number;
     totalPages: number;
     total: number;
}) {
     const href = (target: number) =>
          buildHref(`/finance/${accountId}`, {
               from: from || undefined,
               to: to || undefined,
               page: target === 1 ? undefined : target,
          });
     const linkClass = buttonVariants({ variant: "outline", size: "sm" });
     const disabledClass = cn(linkClass, "pointer-events-none opacity-50");

     return (
          <div className="flex items-center justify-between border-t p-3 text-sm">
               <span className="text-muted-foreground">
                    {total} mutasi · Halaman {page} dari {totalPages}
               </span>
               <div className="flex gap-2">
                    {page > 1 ? (
                         <Link href={href(page - 1)} className={linkClass}>Sebelumnya</Link>
                    ) : (
                         <span className={disabledClass}>Sebelumnya</span>
                    )}
                    {page < totalPages ? (
                         <Link href={href(page + 1)} className={linkClass}>Berikutnya</Link>
                    ) : (
                         <span className={disabledClass}>Berikutnya</span>
                    )}
               </div>
          </div>
     );
}

export function FinanceListPagination({
     basePath,
     q,
     page,
     totalPages,
     total,
}: {
     basePath: string;
     q: string;
     page: number;
     totalPages: number;
     total: number;
}) {
     const href = (target: number) =>
          buildHref(basePath, { q: q || undefined, page: target === 1 ? undefined : target });
     const linkClass = buttonVariants({ variant: "outline", size: "sm" });
     const disabledClass = cn(linkClass, "pointer-events-none opacity-50");

     return (
          <div className="flex items-center justify-between border-t p-3 text-sm">
               <span className="text-muted-foreground">{total} data · Halaman {page} dari {totalPages}</span>
               <div className="flex gap-2">
                    {page > 1 ? (
                         <Link href={href(page - 1)} className={linkClass}>Sebelumnya</Link>
                    ) : (
                         <span className={disabledClass}>Sebelumnya</span>
                    )}
                    {page < totalPages ? (
                         <Link href={href(page + 1)} className={linkClass}>Berikutnya</Link>
                    ) : (
                         <span className={disabledClass}>Berikutnya</span>
                    )}
               </div>
          </div>
     );
}
