import { Pencil } from "lucide-react";
import type { BankAccount } from "@prisma/client";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AccountTypeBadge, StatusBadge } from "@/components/data/status-badge";
import { ToggleActiveButton } from "@/components/data/toggle-active-button";
import { formatRupiah } from "@/lib/format";
import { bigintToInputString } from "@/lib/money";
import { setBankAccountActive } from "./actions";
import { BankAccountFormDialog, type BankAccountFormData } from "./bank-account-form";

function toFormData(account: BankAccount): BankAccountFormData {
     return {
          id: account.id,
          name: account.name,
          type: account.type,
          bankName: account.bankName ?? "",
          accountNumber: account.accountNumber ?? "",
          accountHolder: account.accountHolder ?? "",
          openingBalance: bigintToInputString(account.openingBalance),
          showOnInvoice: account.showOnInvoice,
     };
}

export function BankAccountTable({ items, hasFilter }: { items: BankAccount[]; hasFilter: boolean }) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    {hasFilter ? "Tidak ada rekening yang cocok." : "Belum ada rekening. Klik Tambah Rekening untuk mulai."}
               </p>
          );
     }

     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Rekening</TableHead>
                         <TableHead>Bank</TableHead>
                         <TableHead className="text-right">Saldo awal</TableHead>
                         <TableHead>Di invoice</TableHead>
                         <TableHead>Status</TableHead>
                         <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((account) => (
                         <TableRow key={account.id}>
                              <TableCell>
                                   <p className="font-medium">{account.name}</p>
                                   <div className="mt-1">
                                        <AccountTypeBadge type={account.type} />
                                   </div>
                              </TableCell>
                              <TableCell>
                                   {account.bankName || account.accountNumber || account.accountHolder ? (
                                        <div className="text-xs">
                                             {account.bankName && <p className="text-sm">{account.bankName}</p>}
                                             {account.accountNumber && <p>{account.accountNumber}</p>}
                                             {account.accountHolder && <p className="text-muted-foreground">a.n. {account.accountHolder}</p>}
                                        </div>
                                   ) : (
                                        "-"
                                   )}
                              </TableCell>
                              <TableCell className="text-right">{formatRupiah(account.openingBalance)}</TableCell>
                              <TableCell>{account.showOnInvoice ? "Ya" : "-"}</TableCell>
                              <TableCell>
                                   <StatusBadge active={account.isActive} />
                              </TableCell>
                              <TableCell>
                                   <div className="flex justify-end gap-1">
                                        <BankAccountFormDialog account={toFormData(account)}>
                                             <Button variant="ghost" size="sm">
                                                  <Pencil className="h-4 w-4" />
                                                  Ubah
                                             </Button>
                                        </BankAccountFormDialog>
                                        <ToggleActiveButton
                                             id={account.id}
                                             name={account.name}
                                             isActive={account.isActive}
                                             action={setBankAccountActive}
                                        />
                                   </div>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}