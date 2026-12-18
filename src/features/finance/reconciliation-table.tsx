import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ReconciliationListRow } from "./reconciliation-queries";

export function ReconciliationHistoryTable({ items }: { items: ReconciliationListRow[] }) {
     if (items.length === 0) {
          return <p className="p-10 text-center text-sm text-muted-foreground">Belum ada rekonsiliasi.</p>;
     }
     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Rekening</TableHead>
                         <TableHead>Periode</TableHead>
                         <TableHead className="text-right">Saldo koran</TableHead>
                         <TableHead className="text-right">Saldo sistem</TableHead>
                         <TableHead className="text-right">Selisih</TableHead>
                         <TableHead className="text-right">Cocok</TableHead>
                         <TableHead className="text-right">Detail</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((item) => (
                         <TableRow key={item.id}>
                              <TableCell className="font-medium">{item.bankAccountName}</TableCell>
                              <TableCell className="whitespace-nowrap">
                                   {formatTanggal(item.periodStart)} – {formatTanggal(item.periodEnd)}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-right tabular-nums">{formatRupiah(item.statementBalance)}</TableCell>
                              <TableCell className="whitespace-nowrap text-right tabular-nums">{formatRupiah(item.systemBalance)}</TableCell>
                              <TableCell className={cn(
                                   "whitespace-nowrap text-right font-semibold tabular-nums",
                                   item.difference !== BigInt(0) && "text-destructive",
                              )}>
                                   {formatRupiah(item.difference)}
                              </TableCell>
                              <TableCell className="text-right">{item.matchCount}</TableCell>
                              <TableCell className="text-right">
                                   <Link href={`/finance/reconciliation/${item.id}`} className="text-sm text-primary hover:underline">
                                        Buka
                                   </Link>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}

