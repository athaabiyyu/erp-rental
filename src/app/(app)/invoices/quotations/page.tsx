import Link from "next/link";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SearchBox } from "@/components/data/search-box";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { parseQuotationParams } from "@/features/quotations/params";
import { listQuotations } from "@/features/quotations/queries";
import { QuotationNav } from "@/features/quotations/quotation-nav";
import { QuotationTable } from "@/features/quotations/quotation-table";

export default async function QuotationsPage({
     searchParams,
}: {
     searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
     await requireUser();
     const params = parseQuotationParams(await searchParams);
     const { items, total, page, totalPages } = await listQuotations(params);
     const hasFilter = params.q !== "" || params.status !== "semua" || params.service !== "semua";

     return (
          <div className="space-y-4">
               <div className="flex flex-wrap items-center justify-between gap-3">
                    <h1 className="text-xl font-semibold">Quotation</h1>
                    <div className="flex flex-wrap items-center gap-2">
                         <Suspense>
                              <SearchBox placeholder="Cari kode, booking, atau customer..." />
                         </Suspense>
                         <Link href="/invoices/quotations/new" className={cn(buttonVariants())}>
                              <Plus className="h-4 w-4" />
                              Tambah Quotation
                         </Link>
                    </div>
               </div>

               <QuotationNav params={params} page={page} totalPages={totalPages} total={total} />

               <Card className="overflow-x-auto">
                    <QuotationTable items={items} hasFilter={hasFilter} />
               </Card>
          </div>
     );
}