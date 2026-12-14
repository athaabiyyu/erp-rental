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
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/data/form-field";
import { driverSchema, type DriverInput } from "@/lib/validations/driver";
import { saveDriver } from "./actions";

export type DriverFormData = {
     id: string;
     name: string;
     phone: string | null;
     simNumber: string | null;
     notes: string | null;
};

function toDefaults(driver?: DriverFormData): DriverInput {
     return {
          name: driver?.name ?? "",
          phone: driver?.phone ?? "",
          simNumber: driver?.simNumber ?? "",
          notes: driver?.notes ?? "",
     };
}

/** `children` adalah tombol pemicu (Tambah atau Ubah). */
export function DriverFormDialog({
     driver,
     children,
}: {
     driver?: DriverFormData;
     children: React.ReactNode;
}) {
     const [open, setOpen] = useState(false);
     const [serverError, setServerError] = useState<string | null>(null);
     const [isPending, startTransition] = useTransition();

     const {
          register,
          handleSubmit,
          reset,
          formState: { errors },
     } = useForm<DriverInput>({
          resolver: zodResolver(driverSchema),
          defaultValues: toDefaults(driver),
     });

     const handleOpenChange = (next: boolean) => {
          if (next) {
               reset(toDefaults(driver));
               setServerError(null);
          }
          setOpen(next);
     };

     const onSubmit = (values: DriverInput) => {
          setServerError(null);
          startTransition(async () => {
               const result = await saveDriver(driver?.id ?? null, values);
               if (result.ok) setOpen(false);
               else setServerError(result.error);
          });
     };

     return (
          <Dialog open={open} onOpenChange={handleOpenChange}>
               <DialogTrigger asChild>{children}</DialogTrigger>
               <DialogContent>
                    <DialogTitle>{driver ? "Ubah Driver" : "Tambah Driver"}</DialogTitle>
                    <DialogDescription className="mt-1">Isi data driver. Hanya nama yang wajib.</DialogDescription>

                    <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
                         <FormField label="Nama" htmlFor="name" error={errors.name?.message}>
                              <Input id="name" autoFocus {...register("name")} />
                         </FormField>

                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Telepon" htmlFor="phone" error={errors.phone?.message}>
                                   <Input id="phone" inputMode="tel" {...register("phone")} />
                              </FormField>
                              <FormField label="Nomor SIM" htmlFor="simNumber" error={errors.simNumber?.message}>
                                   <Input id="simNumber" {...register("simNumber")} />
                              </FormField>
                         </div>

                         <FormField label="Catatan" htmlFor="notes" error={errors.notes?.message}>
                              <Textarea id="notes" rows={2} {...register("notes")} />
                         </FormField>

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