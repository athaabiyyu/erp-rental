import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { LedgerRow } from "./queries";

export function LedgerTable({ rows, hasDateFilter }: { rows: LedgerRow[]; hasDateFilter: boolean }) {
     if (rows.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    {hasDateFilter ? "Tidak ada mutasi pada rentang tanggal ini." : "Belum ada mutasi di rekening ini."}
               </p>
          );
     }

     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Tanggal</TableHead>
                         <TableHead>Keterangan</TableHead>
                         <TableHead className="text-right">Masuk</TableHead>
                         <TableHead className="text-right">Keluar</TableHead>
                         <TableHead className="text-right">Saldo berjalan</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {rows.map((row) => (
                         <TableRow key={row.id}>
                              <TableCell className="whitespace-nowrap">{formatTanggal(new Date(`${row.date}T00:00:00.000Z`))}</TableCell>
                              <TableCell>{row.description}</TableCell>
                              <TableCell className="whitespace-nowrap text-right tabular-nums">
                                   {row.direction === "MASUK" ? formatRupiah(row.amount) : "-"}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-right tabular-nums">
                                   {row.direction === "KELUAR" ? formatRupiah(row.amount) : "-"}
                              </TableCell>
                              <TableCell className={cn("whitespace-nowrap text-right font-medium tabular-nums", row.balance < BigInt(0) && "text-red-600")}>
                                   {formatRupiah(row.balance)}
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}
