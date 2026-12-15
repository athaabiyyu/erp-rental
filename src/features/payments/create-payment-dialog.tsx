"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import {
     Dialog,
     DialogContent,
     DialogDescription,
     DialogTitle,
     DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/data/form-field";
import { todayJakartaInput } from "@/lib/date-input";
import { formatRupiah } from "@/lib/format";
import { bigintToInputString } from "@/lib/money";
import {
     PAYMENT_METHODS,
     PAYMENT_METHOD_LABEL,
     PAYMENT_TYPES,
     PAYMENT_TYPE_LABEL,
     createPaymentSchema,
     type CreatePaymentValues,
} from "@/lib/validations/payment";
import { createPayment } from "./actions";
import type { BankOption } from "./types";

function buildDefaults(invoiceId: string, banks: BankOption[]): CreatePaymentValues {
     return {
          invoiceId,
          paymentDate: todayJakartaInput(),
          amount: "",
          type: "DP",
          method: "TRANSFER",
          bankAccountId: banks[0]?.id ?? "",
          notes: "",
     };
}

export function CreatePaymentDialog({
     invoiceId,
     code,
     remaining,
     banks,
     children,
}: {
     invoiceId: string;
     code: string;
     /** Sisa tagihan sebagai teks (BigInt tidak bisa lewat props). */
     remaining: string;
     banks: BankOption[];
     children: ReactNode;
}) {
     const [open, setOpen] = useState(false);
     const [serverError, setServerError] = useState<string | null>(null);
     const [isPending, startTransition] = useTransition();

     const {
          register,
          handleSubmit,
          reset,
          setValue,
          formState: { errors },
     } = useForm<CreatePaymentValues>({
          resolver: zodResolver(createPaymentSchema),
          defaultValues: buildDefaults(invoiceId, banks),
     });

     function handleOpenChange(next: boolean) {
          if (next) {
               reset(buildDefaults(invoiceId, banks));
               setServerError(null);
          }
          setOpen(next);
     }

     const onSubmit = handleSubmit((values) => {
          setServerError(null);
          startTransition(async () => {
               const result = await createPayment(values);
               if (!result.ok) {
                    setServerError(result.error);
                    return;
               }
               setOpen(false);
          });
     });

     return (
          <Dialog open={open} onOpenChange={handleOpenChange}>
               <DialogTrigger asChild>{children}</DialogTrigger>
               <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogTitle>Catat pembayaran {code}</DialogTitle>
                    <DialogDescription>Sisa tagihan saat ini {formatRupiah(BigInt(remaining))}.</DialogDescription>

                    <form onSubmit={onSubmit} className="mt-4 space-y-4">
                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Tanggal bayar" htmlFor="paymentDate" error={errors.paymentDate?.message}>
                                   <Input id="paymentDate" type="date" {...register("paymentDate")} />
                              </FormField>
                              <FormField label="Tipe" htmlFor="type" error={errors.type?.message}>
                                   <Select id="type" {...register("type")}>
                                        {PAYMENT_TYPES.map((t) => (
                                             <option key={t} value={t}>
                                                  {PAYMENT_TYPE_LABEL[t]}
                                             </option>
                                        ))}
                                   </Select>
                              </FormField>
                         </div>

                         <FormField label="Jumlah (Rp)" htmlFor="amount" error={errors.amount?.message}>
                              <Input id="amount" inputMode="numeric" placeholder="mis. 1000000" {...register("amount")} />
                         </FormField>
                         <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                   setValue("amount", bigintToInputString(BigInt(remaining)), { shouldValidate: true })
                              }
                         >
                              Isi sisa tagihan
                         </Button>

                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Metode" htmlFor="method" error={errors.method?.message}>
                                   <Select id="method" {...register("method")}>
                                        {PAYMENT_METHODS.map((m) => (
                                             <option key={m} value={m}>
                                                  {PAYMENT_METHOD_LABEL[m]}
                                             </option>
                                        ))}
                                   </Select>
                              </FormField>
                              <FormField label="Rekening tujuan" htmlFor="bankAccountId" error={errors.bankAccountId?.message}>
                                   <Select id="bankAccountId" {...register("bankAccountId")}>
                                        <option value="">Pilih rekening</option>
                                        {banks.map((b) => (
                                             <option key={b.id} value={b.id}>
                                                  {b.label}
                                             </option>
                                        ))}
                                   </Select>
                              </FormField>
                         </div>
                         {banks.length === 0 && (
                              <p className="text-xs text-destructive">
                                   Belum ada rekening aktif. Tambahkan dulu di Master Data, tab Rekening.
                              </p>
                         )}

                         <FormField label="Catatan (opsional)" htmlFor="notes" error={errors.notes?.message}>
                              <Textarea id="notes" rows={2} {...register("notes")} />
                         </FormField>

                         {serverError && <p className="text-sm text-destructive">{serverError}</p>}

                         <div className="flex justify-end gap-2">
                              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                                   Batal
                              </Button>
                              <Button type="submit" disabled={isPending || banks.length === 0}>
                                   {isPending ? "Menyimpan..." : "Simpan pembayaran"}
                              </Button>
                         </div>
                    </form>
               </DialogContent>
          </Dialog>
     );
}