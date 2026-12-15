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
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/data/form-field";
import { voidPaymentSchema, type VoidPaymentValues } from "@/lib/validations/payment";
import { voidPayment } from "./actions";

export function VoidPaymentDialog({
     id,
     label,
     children,
}: {
     id: string;
     label: string;
     children: ReactNode;
}) {
     const [open, setOpen] = useState(false);
     const [serverError, setServerError] = useState<string | null>(null);
     const [isPending, startTransition] = useTransition();

     const {
          register,
          handleSubmit,
          reset,
          formState: { errors },
     } = useForm<VoidPaymentValues>({
          resolver: zodResolver(voidPaymentSchema),
          defaultValues: { reason: "" },
     });

     function handleOpenChange(next: boolean) {
          if (next) {
               reset({ reason: "" });
               setServerError(null);
          }
          setOpen(next);
     }

     const onSubmit = handleSubmit((values) => {
          setServerError(null);
          startTransition(async () => {
               const result = await voidPayment(id, values);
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
               <DialogContent>
                    <DialogTitle>Batalkan pembayaran</DialogTitle>
                    <DialogDescription>
                         {label}. Pembayaran yang dibatalkan tidak dihitung lagi, tapi tetap tercatat di riwayat.
                    </DialogDescription>

                    <form onSubmit={onSubmit} className="mt-4 space-y-4">
                         <FormField label="Alasan pembatalan" htmlFor="reason" error={errors.reason?.message}>
                              <Textarea id="reason" rows={3} {...register("reason")} />
                         </FormField>

                         {serverError && <p className="text-sm text-destructive">{serverError}</p>}

                         <div className="flex justify-end gap-2">
                              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                                   Kembali
                              </Button>
                              <Button type="submit" className="text-destructive" variant="ghost" disabled={isPending}>
                                   {isPending ? "Memproses..." : "Batalkan pembayaran"}
                              </Button>
                         </div>
                    </form>
               </DialogContent>
          </Dialog>
     );
}