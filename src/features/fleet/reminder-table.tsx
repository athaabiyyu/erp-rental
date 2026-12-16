import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { DOC_LABEL, REMINDER_WINDOW_DAYS, describeDays, type Reminder } from "@/lib/reminder-calc";
import { dmy } from "@/lib/schedule-calc";

export function ReminderTable({ items }: { items: Reminder[] }) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    Tidak ada dokumen yang lewat atau jatuh tempo dalam {REMINDER_WINDOW_DAYS} hari. Semua aman.
               </p>
          );
     }

     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Kendaraan</TableHead>
                         <TableHead>Dokumen</TableHead>
                         <TableHead>Jatuh tempo</TableHead>
                         <TableHead>Sisa</TableHead>
                         <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((r) => (
                         <TableRow key={`${r.vehicleId}-${r.kind}`}>
                              <TableCell>
                                   <p className="font-medium">{r.plate}</p>
                                   <p className="text-xs text-muted-foreground">{r.model}</p>
                              </TableCell>
                              <TableCell className="text-sm">{DOC_LABEL[r.kind]}</TableCell>
                              <TableCell className="whitespace-nowrap text-sm">{dmy(r.dueDate)}</TableCell>
                              <TableCell>
                                   <span
                                        className={cn(
                                             "inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                                             r.level === "LEWAT" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700",
                                        )}
                                   >
                                        {describeDays(r.daysLeft)}
                                   </span>
                              </TableCell>
                              <TableCell>
                                   <div className="flex justify-end">
                                        <Link
                                             href="/master-data/vehicles"
                                             className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
                                        >
                                             Perbarui di Master Data
                                        </Link>
                                   </div>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}