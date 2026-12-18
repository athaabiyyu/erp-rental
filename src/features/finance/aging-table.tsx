import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AGING_BUCKET_LABEL, type AgingBucket } from "@/lib/aging-calc";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AgingRow, AgingSummary } from "./aging-queries";

export function AgingSummaryCards({
     summary,
     totalAmount,
}: {
     summary: AgingSummary[];
     totalAmount: bigint;
}) {
     return (
          <div className="space-y-3">
               <Card className="p-4">
                    <p className="text-xs text-muted-foreground">Total tagihan tersisa</p>
                    <p className="mt-1 text-lg font-semibold tabular-nums">{formatRupiah(totalAmount)}</p>
               </Card>
               <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {summary.map((item) => (
                         <Card key={item.bucket} className="p-4">
                              <p className="text-xs text-muted-foreground">{AGING_BUCKET_LABEL[item.bucket]}</p>
                              <p className="mt-1 font-semibold tabular-nums">{formatRupiah(item.amount)}</p>
                              <p className="text-xs text-muted-foreground">{item.count} tagihan</p>
                         </Card>
                    ))}
               </div>
          </div>
     );
}

function ageLabel(bucket: AgingBucket, daysOverdue: number | null) {
     if (bucket === "TANPA_TANGGAL") return AGING_BUCKET_LABEL[bucket];
     if (bucket === "BELUM_JATUH_TEMPO") return AGING_BUCKET_LABEL[bucket];
     return `${AGING_BUCKET_LABEL[bucket]}${daysOverdue === null ? "" : ` (${daysOverdue} hari)`}`;
}

export function AgingTable({
     items,
     hasFilter,
     type,
}: {
     items: AgingRow[];
     hasFilter: boolean;
     type: "UTANG" | "PIUTANG";
}) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    {hasFilter ? "Tidak ada tagihan yang cocok." : `Belum ada ${type === "UTANG" ? "utang vendor" : "piutang pelanggan"}.`}
               </p>
          );
     }
     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>{type === "UTANG" ? "Vendor" : "Pelanggan"}</TableHead>
                         <TableHead>Referensi</TableHead>
                         <TableHead>Tanggal tagihan</TableHead>
                         <TableHead>Jatuh tempo</TableHead>
                         <TableHead>Umur tagihan</TableHead>
                         <TableHead className="text-right">Sisa tagihan</TableHead>
                         <TableHead className="text-right">Sumber</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((item) => (
                         <TableRow key={item.id}>
                              <TableCell className="font-medium">{item.partyName}</TableCell>
                              <TableCell>
                                   <p className="font-medium">{item.reference}</p>
                                   <p className="text-xs text-muted-foreground">{item.description}</p>
                              </TableCell>
                              <TableCell className="whitespace-nowrap">{formatTanggal(item.issueDate)}</TableCell>
                              <TableCell className="whitespace-nowrap">
                                   {item.dueDate ? formatTanggal(item.dueDate) : "Belum dicatat"}
                              </TableCell>
                              <TableCell className={cn(
                                   "whitespace-nowrap",
                                   item.bucket !== "BELUM_JATUH_TEMPO" && item.bucket !== "TANPA_TANGGAL" && "font-medium text-destructive",
                              )}>
                                   {ageLabel(item.bucket, item.daysOverdue)}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">
                                   {formatRupiah(item.amount)}
                              </TableCell>
                              <TableCell className="text-right">
                                   <Link href={item.href} className="text-sm text-primary hover:underline">
                                        Buka
                                   </Link>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}
