import { Suspense } from "react";
import Link from "next/link";
import { Receipt } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ServiceTypeBadge } from "@/components/data/status-badge";
import { SearchBox } from "@/components/data/search-box";
import { formatRupiah } from "@/lib/format";
import { formatMarginBp } from "@/lib/cost-calc";
import { requireUser } from "@/lib/session";
import { cn } from "@/lib/utils";
import { CostingNav } from "@/features/costing/costing-nav";
import { listCostingBookings } from "@/features/costing/queries";

export default async function CostingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const page = Math.max(1, Number.parseInt(typeof sp.page === "string" ? sp.page : "1", 10) || 1);

  const { items, page: currentPage, totalPages } = await listCostingBookings({ q, page });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Biaya & HPP</h1>
        <p className="text-sm text-muted-foreground">
          Pendapatan dihitung dari invoice TERBIT tanpa PPN. HPP dari semua biaya aktif (lunas dan utang).
        </p>
      </div>

      <Suspense fallback={null}>
        <SearchBox placeholder="Cari kode, customer, atau tujuan..." />
      </Suspense>

      <Card className="overflow-hidden">
        {items.length === 0 ? (
          <p className="p-10 text-center text-sm text-muted-foreground">
            {q ? "Tidak ada booking yang cocok." : "Belum ada booking."}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Booking</TableHead>
                <TableHead>Layanan</TableHead>
                <TableHead className="text-right">Pendapatan</TableHead>
                <TableHead className="text-right">HPP</TableHead>
                <TableHead className="text-right">Laba kotor</TableHead>
                <TableHead className="text-right">Margin</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((b) => (
                <TableRow key={b.id}>
                  <TableCell>
                    <p className="font-medium">{b.code}</p>
                    <p className="text-xs text-muted-foreground">{b.customerName}</p>
                  </TableCell>
                  <TableCell>
                    <ServiceTypeBadge type={b.serviceType} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    {b.invoiceCount === 0 ? <span className="text-muted-foreground">Belum ada invoice</span> : formatRupiah(b.revenue)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right">{formatRupiah(b.cost)}</TableCell>
                  <TableCell className={cn("whitespace-nowrap text-right", b.profit < BigInt(0) && "text-red-600")}>
                    {formatRupiah(b.profit)}
                  </TableCell>
                  <TableCell className={cn("whitespace-nowrap text-right font-medium", b.profit < BigInt(0) && "text-red-600")}>
                    {formatMarginBp(b.marginBp)}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <Link href={`/costing/${b.id}`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
                        <Receipt className="h-4 w-4" />
                        Biaya
                      </Link>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <CostingNav q={q} page={currentPage} totalPages={totalPages} />
      </Card>
    </div>
  );
}