"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
     Dialog,
     DialogContent,
     DialogDescription,
     DialogTitle,
     DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { FormField } from "@/components/data/form-field";
import {
     BANK_ACCOUNT_TYPES,
     BANK_ACCOUNT_TYPE_LABEL,
     bankAccountSchema,
     type BankAccountInput,
} from "@/lib/validations/bank-account";
import { saveBankAccount } from "./actions";

// openingBalance berupa string angka (BigInt tidak bisa dikirim ke client sebagai props).
export type BankAccountFormData = BankAccountInput & { id: string };

function toDefaults(account?: BankAccountFormData): BankAccountInput {
     return {
          name: account?.name ?? "",
          type: account?.type ?? "BANK",
          bankName: account?.bankName ?? "",
          accountNumber: account?.accountNumber ?? "",
          accountHolder: account?.accountHolder ?? "",
          openingBalance: account?.openingBalance ?? "0",
          showOnInvoice: account?.showOnInvoice ?? false,
     };
}

/** `children` adalah tombol pemicu (Tambah atau Ubah). */
export function BankAccountFormDialog({
     account,
     children,
}: {
     account?: BankAccountFormData;
     children: React.ReactNode;
}) {
     const [open, setOpen] = useState(false);
     const [serverError, setServerError] = useState<string | null>(null);
     const [isPending, startTransition] = useTransition();

     const {
          register,
          handleSubmit,
          reset,
          watch,
          formState: { errors },
     } = useForm<BankAccountInput>({
          resolver: zodResolver(bankAccountSchema),
          defaultValues: toDefaults(account),
     });

     const isBank = watch("type") === "BANK";

     const handleOpenChange = (next: boolean) => {
          if (next) {
               reset(toDefaults(account));
               setServerError(null);
          }
          setOpen(next);
     };

     const onSubmit = (values: BankAccountInput) => {
          setServerError(null);
          startTransition(async () => {
               const result = await saveBankAccount(account?.id ?? null, values);
               if (result.ok) setOpen(false);
               else setServerError(result.error);
          });
     };

     return (
          <Dialog open={open} onOpenChange={handleOpenChange}>
               <DialogTrigger asChild>{children}</DialogTrigger>
               <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogTitle>{account ? "Ubah Rekening" : "Tambah Rekening"}</DialogTitle>
                    <DialogDescription className="mt-1">
                         Untuk tipe Bank, nama bank, nomor rekening, dan atas nama wajib diisi.
                    </DialogDescription>

                    <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Nama rekening" htmlFor="name" error={errors.name?.message}>
                                   <Input id="name" autoFocus placeholder="mis. BCA Operasional" {...register("name")} />
                              </FormField>
                              <FormField label="Tipe" htmlFor="type" error={errors.type?.message}>
                                   <Select id="type" {...register("type")}>
                                        {BANK_ACCOUNT_TYPES.map((t) => (
                                             <option key={t} value={t}>
                                                  {BANK_ACCOUNT_TYPE_LABEL[t]}
                                             </option>
                                        ))}
                                   </Select>
                              </FormField>
                         </div>

                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label={isBank ? "Nama bank *" : "Nama bank"} htmlFor="bankName" error={errors.bankName?.message}>
                                   <Input id="bankName" {...register("bankName")} />
                              </FormField>
                              <FormField
                                   label={isBank ? "Nomor rekening *" : "Nomor rekening"}
                                   htmlFor="accountNumber"
                                   error={errors.accountNumber?.message}
                              >
                                   <Input id="accountNumber" inputMode="numeric" {...register("accountNumber")} />
                              </FormField>
                         </div>

                         <FormField
                              label={isBank ? "Atas nama *" : "Atas nama"}
                              htmlFor="accountHolder"
                              error={errors.accountHolder?.message}
                         >
                              <Input id="accountHolder" {...register("accountHolder")} />
                         </FormField>

                         <FormField label="Saldo awal (Rp)" htmlFor="openingBalance" error={errors.openingBalance?.message}>
                              <Input id="openingBalance" inputMode="numeric" placeholder="0" {...register("openingBalance")} />
                         </FormField>

                         {isBank && (
                              <div className="flex items-center gap-2">
                                   <input
                                        id="showOnInvoice"
                                        type="checkbox"
                                        className="h-4 w-4 rounded border-input"
                                        {...register("showOnInvoice")}
                                   />
                                   <Label htmlFor="showOnInvoice">Tampilkan di invoice (OUR BANK ACCOUNT)</Label>
                              </div>
                         )}

                         {serverError && (
                              <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
                                   {serverError}
                              </p>
                         )}

                         <div className="flex justify-end gap-2 pt-2">
                              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                                   Batal
                              </Button>
                              <Button type="submit" disabled={isPending}>
                                   {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                                   Simpan
                              </Button>
                         </div>
                    </form>
               </DialogContent>
          </Dialog>
     );
}