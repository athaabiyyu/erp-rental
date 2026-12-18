"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormField } from "@/components/data/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { todayJakartaInput } from "@/lib/date-input";
import {
     EXPENSE_CATEGORIES,
     EXPENSE_CATEGORY_LABEL,
     expenseSchema,
     transferSchema,
     type ExpenseValues,
     type TransferValues,
} from "@/lib/validations/finance";
import { createExpense, createTransfer, updateExpense, updateTransfer } from "./actions";
import type { ExpenseRow, TransferRow } from "./queries";

type AccountOption = { id: string; label: string };

function expenseDefaults(expense?: ExpenseRow): ExpenseValues {
     return {
          category: expense?.category ?? "OPERASIONAL",
          description: expense?.description ?? "",
          amount: expense?.amount ?? "",
          expenseDate: expense?.expenseDate ?? todayJakartaInput(),
          bankAccountId: expense?.bankAccountId ?? "",
          notes: expense?.notes ?? "",
     };
}

export function ExpenseFormDialog({
     expense,
     accounts,
     children,
}: {
     expense?: ExpenseRow;
     accounts: AccountOption[];
     children: ReactNode;
}) {
     const [open, setOpen] = useState(false);
     const [serverError, setServerError] = useState<string | null>(null);
     const [pending, startTransition] = useTransition();
     const form = useForm<ExpenseValues>({
          resolver: zodResolver(expenseSchema),
          defaultValues: expenseDefaults(expense),
     });
     const { register, handleSubmit, reset, formState: { errors } } = form;

     const accountOptions =
          expense && !accounts.some((account) => account.id === expense.bankAccountId)
               ? [...accounts, { id: expense.bankAccountId, label: `${expense.bankAccountName} (nonaktif)` }]
               : accounts;

     function handleOpenChange(next: boolean) {
          setOpen(next);
          if (next) {
               reset(expenseDefaults(expense));
               setServerError(null);
          }
     }

     function onSubmit(values: ExpenseValues) {
          setServerError(null);
          startTransition(async () => {
               const result = expense ? await updateExpense(expense.id, values) : await createExpense(values);
               if (!result.ok) {
                    setServerError(result.error);
                    return;
               }
               setOpen(false);
          });
     }

     return (
          <Dialog open={open} onOpenChange={handleOpenChange}>
               <DialogTrigger asChild>{children}</DialogTrigger>
               <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogTitle>{expense ? "Ubah Pengeluaran" : "Catat Pengeluaran"}</DialogTitle>
                    <DialogDescription>Catat pengeluaran operasional yang sudah dibayar dari rekening.</DialogDescription>
                    <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Kategori" htmlFor="expense-category" error={errors.category?.message}>
                                   <Select id="expense-category" {...register("category")}>
                                        {EXPENSE_CATEGORIES.map((category) => (
                                             <option key={category} value={category}>{EXPENSE_CATEGORY_LABEL[category]}</option>
                                        ))}
                                   </Select>
                              </FormField>
                              <FormField label="Tanggal bayar" htmlFor="expense-date" error={errors.expenseDate?.message}>
                                   <Input id="expense-date" type="date" {...register("expenseDate")} />
                              </FormField>
                         </div>
                         <FormField label="Deskripsi" htmlFor="expense-description" error={errors.description?.message}>
                              <Input id="expense-description" placeholder="mis. Listrik kantor" {...register("description")} />
                         </FormField>
                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Jumlah (Rp)" htmlFor="expense-amount" error={errors.amount?.message}>
                                   <Input id="expense-amount" inputMode="numeric" placeholder="mis. 350000" {...register("amount")} />
                              </FormField>
                              <FormField label="Dibayar dari rekening" htmlFor="expense-account" error={errors.bankAccountId?.message}>
                                   <Select id="expense-account" {...register("bankAccountId")}>
                                        <option value="">Pilih rekening</option>
                                        {accountOptions.map((account) => (
                                             <option key={account.id} value={account.id}>{account.label}</option>
                                        ))}
                                   </Select>
                              </FormField>
                         </div>
                         {accountOptions.length === 0 && (
                              <p className="text-xs text-destructive">Belum ada rekening aktif. Tambahkan rekening dari Master Data.</p>
                         )}
                         <FormField label="Catatan (opsional)" htmlFor="expense-notes" error={errors.notes?.message}>
                              <Textarea id="expense-notes" rows={3} {...register("notes")} />
                         </FormField>
                         {serverError && <p className="text-sm text-destructive">{serverError}</p>}
                         <div className="flex justify-end gap-2">
                              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>Batal</Button>
                              <Button type="submit" disabled={pending || accountOptions.length === 0}>
                                   {pending ? "Menyimpan..." : "Simpan"}
                              </Button>
                         </div>
                    </form>
               </DialogContent>
          </Dialog>
     );
}

function transferDefaults(transfer?: TransferRow): TransferValues {
     return {
          transactionDate: transfer?.date ?? todayJakartaInput(),
          amount: transfer?.amount ?? "",
          fromBankAccountId: transfer?.fromBankAccountId ?? "",
          toBankAccountId: transfer?.toBankAccountId ?? "",
          notes: transfer?.notes ?? "",
     };
}

export function TransferFormDialog({
     transfer,
     accounts,
     children,
}: {
     transfer?: TransferRow;
     accounts: AccountOption[];
     children: ReactNode;
}) {
     const [open, setOpen] = useState(false);
     const [serverError, setServerError] = useState<string | null>(null);
     const [pending, startTransition] = useTransition();
     const form = useForm<TransferValues>({
          resolver: zodResolver(transferSchema),
          defaultValues: transferDefaults(transfer),
     });
     const { register, handleSubmit, reset, formState: { errors } } = form;

     const accountOptions = [...accounts];
     if (transfer) {
          if (!accountOptions.some((account) => account.id === transfer.fromBankAccountId)) {
               accountOptions.push({ id: transfer.fromBankAccountId, label: `${transfer.fromBankAccountName} (nonaktif)` });
          }
          if (!accountOptions.some((account) => account.id === transfer.toBankAccountId)) {
               accountOptions.push({ id: transfer.toBankAccountId, label: `${transfer.toBankAccountName} (nonaktif)` });
          }
     }

     function handleOpenChange(next: boolean) {
          setOpen(next);
          if (next) {
               reset(transferDefaults(transfer));
               setServerError(null);
          }
     }

     function onSubmit(values: TransferValues) {
          setServerError(null);
          startTransition(async () => {
               const result = transfer
                    ? await updateTransfer(transfer.transferId, values)
                    : await createTransfer(values);
               if (!result.ok) {
                    setServerError(result.error);
                    return;
               }
               setOpen(false);
          });
     }

     return (
          <Dialog open={open} onOpenChange={handleOpenChange}>
               <DialogTrigger asChild>{children}</DialogTrigger>
               <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogTitle>{transfer ? "Ubah Transfer" : "Transfer Antar Rekening"}</DialogTitle>
                    <DialogDescription>
                         Transfer dicatat sebagai kas keluar pada rekening asal dan kas masuk pada rekening tujuan.
                    </DialogDescription>
                    <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
                         <FormField label="Tanggal transfer" htmlFor="transfer-date" error={errors.transactionDate?.message}>
                              <Input id="transfer-date" type="date" {...register("transactionDate")} />
                         </FormField>
                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Rekening asal" htmlFor="transfer-from" error={errors.fromBankAccountId?.message}>
                                   <Select id="transfer-from" {...register("fromBankAccountId")}>
                                        <option value="">Pilih rekening</option>
                                        {accountOptions.map((account) => (
                                             <option key={account.id} value={account.id}>{account.label}</option>
                                        ))}
                                   </Select>
                              </FormField>
                              <FormField label="Rekening tujuan" htmlFor="transfer-to" error={errors.toBankAccountId?.message}>
                                   <Select id="transfer-to" {...register("toBankAccountId")}>
                                        <option value="">Pilih rekening</option>
                                        {accountOptions.map((account) => (
                                             <option key={account.id} value={account.id}>{account.label}</option>
                                        ))}
                                   </Select>
                              </FormField>
                         </div>
                         <FormField label="Jumlah (Rp)" htmlFor="transfer-amount" error={errors.amount?.message}>
                              <Input id="transfer-amount" inputMode="numeric" placeholder="mis. 1000000" {...register("amount")} />
                         </FormField>
                         {accounts.length < 2 && !transfer && (
                              <p className="text-xs text-destructive">Transfer memerlukan minimal dua rekening aktif.</p>
                         )}
                         <FormField label="Catatan (opsional)" htmlFor="transfer-notes" error={errors.notes?.message}>
                              <Textarea id="transfer-notes" rows={3} {...register("notes")} />
                         </FormField>
                         {serverError && <p className="text-sm text-destructive">{serverError}</p>}
                         <div className="flex justify-end gap-2">
                              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>Batal</Button>
                              <Button type="submit" disabled={pending || (accounts.length < 2 && !transfer)}>
                                   {pending ? "Menyimpan..." : "Simpan transfer"}
                              </Button>
                         </div>
                    </form>
               </DialogContent>
          </Dialog>
     );
}
