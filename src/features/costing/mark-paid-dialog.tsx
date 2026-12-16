"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FormField } from "@/components/data/form-field";
import { todayJakartaInput } from "@/lib/date-input";
import { markPaidSchema, type MarkPaidValues } from "@/lib/validations/cost";
import type { BankOption } from "@/features/payments/types";
import { markCostPaid } from "./actions";

export function MarkPaidDialog({
     id,
     description,
     banks,
     children,
}: {
     id: string;
     description: string;
     banks: BankOption[];
     children: ReactNode;
}) {
     const [open, setOpen] = useState(false);
     const [serverError, setServerError] = useState<string | null>(null);
     const [pending, startTransition] = useTransition();

     const form = useForm<MarkPaidValues>({
          resolver: zodResolver(markPaidSchema),
          defaultValues: { paidDate: todayJakartaInput(), bankAccountId: "" },
     });
     const { register, handleSubmit, reset, formState } = form;
     const { errors } = formState;

     function handleOpenChange(next: boolean) {
          setOpen(next);
          if (next) {
               reset({ paidDate: todayJakartaInput(), bankAccountId: "" });
               setServerError(null);
          }
     }

     function onSubmit(values: MarkPaidValues) {
          setServerError(null);
          startTransition(async () => {
               const res = await markCostPaid(id, values);
               if (!res.ok) {
                    setServerError(res.error);
                    return;
               }
               setOpen(false);
          });
     }

     return (
          <Dialog open={open} onOpenChange={handleOpenChange}>
               <DialogTrigger asChild>{children}</DialogTrigger>
               <DialogContent>
                    <DialogTitle>Tandai Lunas</DialogTitle>
                    <DialogDescription>{description}</DialogDescription>

                    <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
                         <FormField label="Tanggal bayar" htmlFor="mp-paidDate" error={errors.paidDate?.message}>
                              <Input id="mp-paidDate" type="date" {...register("paidDate")} />
                         </FormField>
                         <FormField label="Dibayar dari rekening (opsional)" htmlFor="mp-bank" error={errors.bankAccountId?.message}>
                              <Select id="mp-bank" {...register("bankAccountId")}>
                                   <option value="">- Tidak dicatat -</option>
                                   {banks.map((b) => (
                                        <option key={b.id} value={b.id}>
                                             {b.label}
                                        </option>
                                   ))}
                              </Select>
                         </FormField>

                         {serverError && <p className="text-sm text-red-600">{serverError}</p>}

                         <div className="flex justify-end gap-2">
                              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                   Batal
                              </Button>
                              <Button type="submit" disabled={pending}>
                                   {pending ? "Menyimpan..." : "Tandai Lunas"}
                              </Button>
                         </div>
                    </form>
               </DialogContent>
          </Dialog>
     );
}