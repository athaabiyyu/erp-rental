"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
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
import { voidInvoiceSchema, type VoidInvoiceValues } from "@/lib/validations/invoice";
import { voidInvoice } from "./actions";

export function VoidInvoiceDialog({
     id,
     code,
     children,
}: {
     id: string;
     code: string;
     children: React.ReactNode;
}) {
     const router = useRouter();
     const [open, setOpen] = useState(false);
     const [isPending, startTransition] = useTransition();
     const [serverError, setServerError] = useState<string | null>(null);

     const {
          register,
          handleSubmit,
          reset,
          formState: { errors },
     } = useForm<VoidInvoiceValues>({
          resolver: zodResolver(voidInvoiceSchema),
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
               const result = await voidInvoice(id, values);
               if (!result.ok) {
                    setServerError(result.error);
                    return;
               }
               setOpen(false);
               router.refresh();
          });
     });

     return (
          <Dialog open={open} onOpenChange={handleOpenChange}>
               <DialogTrigger asChild>{children}</DialogTrigger>
               <DialogContent>
                    <DialogTitle>Void invoice {code}</DialogTitle>
                    <DialogDescription>
                         Invoice yang di-void tetap tersimpan dan nomornya tidak dipakai ulang. Tindakan ini tidak bisa dibatalkan.
                    </DialogDescription>

                    <form onSubmit={onSubmit} className="mt-4 space-y-4">
                         <FormField label="Alasan void" htmlFor="reason" error={errors.reason?.message}>
                              <Textarea id="reason" rows={3} {...register("reason")} />
                         </FormField>

                         {serverError && <p className="text-sm text-destructive">{serverError}</p>}

                         <div className="flex justify-end gap-2">
                              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                                   Batal
                              </Button>
                              <Button type="submit" disabled={isPending}>
                                   {isPending ? "Memproses..." : "Void invoice"}
                              </Button>
                         </div>
                    </form>
               </DialogContent>
          </Dialog>
     );
}