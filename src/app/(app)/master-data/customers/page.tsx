import { Suspense } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PaginationNav } from "@/components/data/pagination-nav";
import { SearchBox } from "@/components/data/search-box";
import { StatusFilter } from "@/components/data/status-filter";
import { CustomerFormDialog } from "@/features/customers/customer-form";
import { CustomerTable } from "@/features/customers/customer-table";
import { listCustomers } from "@/features/customers/queries";
import { parseListParams, type SearchParams } from "@/lib/pagination";
import { requireUser } from "@/lib/session";

export const metadata = { title: "Customer | ERP Rental, Travel & Tour" };

const BASE_PATH = "/master-data/customers";

export default async function CustomersPage({
     searchParams,
}: {
     searchParams: Promise<SearchParams>;
}) {
     await requireUser();

     const params = parseListParams(await searchParams);
     const { items, total, page, totalPages } = await listCustomers(params);

     return (
          <div className="space-y-4">
               <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
                         <Suspense>
                              <SearchBox placeholder="Cari nama, kontak, atau telepon..." />
                         </Suspense>
                         <StatusFilter basePath={BASE_PATH} status={params.status} q={params.q} />
                    </div>
                    <CustomerFormDialog>
                         <Button>
                              <Plus className="h-4 w-4" />
                              Tambah Customer
                         </Button>
                    </CustomerFormDialog>
               </div>

               <Card>
                    <CustomerTable items={items} hasFilter={params.q !== "" || params.status !== "aktif"} />
               </Card>

               <PaginationNav
                    basePath={BASE_PATH}
                    page={page}
                    totalPages={totalPages}
                    total={total}
                    q={params.q}
                    status={params.status}
               />
          </div>
     );
}