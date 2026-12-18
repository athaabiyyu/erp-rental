import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatRupiah, formatTanggal } from "@/lib/format";
import { EXPENSE_CATEGORY_LABEL } from "@/lib/validations/finance";
import type { BankOption } from "@/features/payments/types";
import { DeleteExpenseButton, DeleteTransferButton } from "./finance-record-actions";
import { ExpenseFormDialog, TransferFormDialog } from "./finance-forms";
import type { ExpenseRow, TransferRow } from "./queries";

function displayDate(value: string) {
     return formatTanggal(new Date(`${value}T00:00:00.000Z`));
}

export function ExpenseTable({
     items,
     accounts,
     hasFilter,
}: {
     items: ExpenseRow[];
     accounts: BankOption[];
     hasFilter?: boolean;
}) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    {hasFilter ? "Tidak ada pengeluaran yang cocok." : "Belum ada pengeluaran operasional."}
               </p>
          );
     }
     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Tanggal</TableHead>
                         <TableHead>Pengeluaran</TableHead>
                         <TableHead>Rekening</TableHead>
                         <TableHead className="text-right">Jumlah</TableHead>
                         <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((expense) => (
                         <TableRow key={expense.id}>
                              <TableCell className="whitespace-nowrap">{displayDate(expense.expenseDate)}</TableCell>
                              <TableCell>
                                   <p className="font-medium">{expense.description}</p>
                                   <p className="text-xs text-muted-foreground">
                                        {EXPENSE_CATEGORY_LABEL[expense.category]}{expense.notes ? ` · ${expense.notes}` : ""}
                                   </p>
                              </TableCell>
                              <TableCell>{expense.bankAccountName}</TableCell>
                              <TableCell className="whitespace-nowrap text-right tabular-nums">{formatRupiah(BigInt(expense.amount))}</TableCell>
                              <TableCell>
                                   <div className="flex justify-end gap-1">
                                        <ExpenseFormDialog expense={expense} accounts={accounts}>
                                             <Button variant="ghost" size="sm"><Pencil className="h-4 w-4" />Ubah</Button>
                                        </ExpenseFormDialog>
                                        <DeleteExpenseButton id={expense.id} description={expense.description} />
                                   </div>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}

export function TransferTable({
     items,
     accounts,
     hasFilter,
}: {
     items: TransferRow[];
     accounts: BankOption[];
     hasFilter?: boolean;
}) {
     if (items.length === 0) {
          return (
               <p className="p-10 text-center text-sm text-muted-foreground">
                    {hasFilter ? "Tidak ada transfer yang cocok." : "Belum ada transfer antar rekening."}
               </p>
          );
     }
     return (
          <Table>
               <TableHeader>
                    <TableRow>
                         <TableHead>Tanggal</TableHead>
                         <TableHead>Dari rekening</TableHead>
                         <TableHead>Ke rekening</TableHead>
                         <TableHead className="text-right">Jumlah</TableHead>
                         <TableHead className="text-right">Aksi</TableHead>
                    </TableRow>
               </TableHeader>
               <TableBody>
                    {items.map((transfer) => (
                         <TableRow key={transfer.transferId}>
                              <TableCell className="whitespace-nowrap">{displayDate(transfer.date)}</TableCell>
                              <TableCell>{transfer.fromBankAccountName}</TableCell>
                              <TableCell>
                                   <p>{transfer.toBankAccountName}</p>
                                   {transfer.notes && <p className="text-xs text-muted-foreground">{transfer.notes}</p>}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-right tabular-nums">{formatRupiah(BigInt(transfer.amount))}</TableCell>
                              <TableCell>
                                   <div className="flex justify-end gap-1">
                                        <TransferFormDialog transfer={transfer} accounts={accounts}>
                                             <Button variant="ghost" size="sm"><Pencil className="h-4 w-4" />Ubah</Button>
                                        </TransferFormDialog>
                                        <DeleteTransferButton
                                             transferId={transfer.transferId}
                                             description={`${transfer.fromBankAccountName} ke ${transfer.toBankAccountName}`}
                                        />
                                   </div>
                              </TableCell>
                         </TableRow>
                    ))}
               </TableBody>
          </Table>
     );
}
