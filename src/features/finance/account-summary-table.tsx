import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { AccountTypeBadge, StatusBadge } from "@/components/data/status-badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { AccountSummaryRow, VendorDebtRow } from "./queries";

export function AccountSummaryTable({ accounts }: { accounts: AccountSummaryRow[] }) {
     if (accounts.length === 0) {
          return <p className="p-10 text-center text-sm text-muted-foreground">Belum ada rekening. Tambahkan rekening dari Master Data.</p>;
     }

     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Rekening</TableHead>
                         <TableHead>Status</TableHead>
                         <TableHead className="text-right">Saldo awal</TableHead>
                         <TableHead className="text-right">Total masuk</TableHead>
                         <TableHead className="text-right">Total keluar</TableHead>
                         <TableHead className="text-right">Saldo</TableHead>
                         <TableHead className="text-right">Buku kas</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {accounts.map((account) => (
                         <TableRow key={account.id}>
                              <TableCell>
                                   <p className="font-medium">{account.name}</p>
                                   <div className="mt-1"><AccountTypeBadge type={account.type} /></div>
                              </TableCell>
                              <TableCell><StatusBadge active={account.isActive} /></TableCell>
                              <TableCell className="whitespace-nowrap text-right tabular-nums">{formatRupiah(account.openingBalance)}</TableCell>
                              <TableCell className="whitespace-nowrap text-right tabular-nums">{formatRupiah(account.totalIn)}</TableCell>
                              <TableCell className="whitespace-nowrap text-right tabular-nums">{formatRupiah(account.totalOut)}</TableCell>
                              <TableCell className={cn("whitespace-nowrap text-right font-semibold tabular-nums", account.balance < BigInt(0) && "text-red-600")}>
                                   {formatRupiah(account.balance)}
                              </TableCell>
                              <TableCell className="text-right">
                                   <Link href={`/finance/${account.id}`} className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
                                        <ArrowUpRight className="h-4 w-4" />
                                        Buka
                                   </Link>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}

export function VendorDebtTable({ debts }: { debts: VendorDebtRow[] }) {
     if (debts.length === 0) {
          return <p className="p-6 text-center text-sm text-muted-foreground">Belum ada biaya berstatus utang.</p>;
     }

     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Vendor</TableHead>
                         <TableHead className="text-right">Biaya aktif</TableHead>
                         <TableHead className="text-right">Total utang</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {debts.map((debt) => (
                         <TableRow key={debt.vendorId ?? "no-vendor"}>
                              <TableCell className="font-medium">{debt.vendorName}</TableCell>
                              <TableCell className="text-right tabular-nums">{debt.itemCount}</TableCell>
                              <TableCell className="whitespace-nowrap text-right font-medium tabular-nums">{formatRupiah(debt.amount)}</TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}
