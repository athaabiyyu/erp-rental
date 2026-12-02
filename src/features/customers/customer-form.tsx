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
import { customerSchema, type CustomerInput } from "@/lib/validations/customer";
import { saveCustomer } from "./actions";

export type CustomerFormData = {
     id: string;
     name: string;
     contactPerson: string | null;
     phone: string | null;
     email: string | null;
     address: string | null;
     notes: string | null;
};

function toDefaults(customer?: CustomerFormData): CustomerInput {
     return {
          name: customer?.name ?? "",
          contactPerson: customer?.contactPerson ?? "",
          phone: customer?.phone ?? "",
          email: customer?.email ?? "",
          address: customer?.address ?? "",
          notes: customer?.notes ?? "",
     };
}

/** `children` adalah tombol pemicu (Tambah atau Ubah). */
export function CustomerFormDialog({
     customer,
     children,
}: {
     customer?: CustomerFormData;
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
     } = useForm<CustomerInput>({
          resolver: zodResolver(customerSchema),
          defaultValues: toDefaults(customer),
     });

     const handleOpenChange = (next: boolean) => {
          if (next) {
               reset(toDefaults(customer));
               setServerError(null);
          }
          setOpen(next);
     };

     const onSubmit = (values: CustomerInput) => {
          setServerError(null);
          startTransition(async () => {
               const result = await saveCustomer(customer?.id ?? null, values);
               if (result.ok) setOpen(false);
               else setServerError(result.error);
          });
     };

     return (
          <Dialog open={open} onOpenChange={handleOpenChange}>
               <DialogTrigger asChild>{children}</DialogTrigger>
               <DialogContent>
                    <DialogTitle>{customer ? "Ubah Customer" : "Tambah Customer"}</DialogTitle>
                    <DialogDescription className="mt-1">
                         Isi data pelanggan. Hanya nama yang wajib.
                    </DialogDescription>

                    <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
                         <FormField label="Nama" htmlFor="name" error={errors.name?.message}>
                              <Input id="name" autoFocus {...register("name")} />
                         </FormField>

                         <FormField label="Kontak (Attention)" htmlFor="contactPerson" error={errors.contactPerson?.message}>
                              <Input id="contactPerson" {...register("contactPerson")} />
                         </FormField>

                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Telepon" htmlFor="phone" error={errors.phone?.message}>
                                   <Input id="phone" inputMode="tel" {...register("phone")} />
                              </FormField>
                              <FormField label="Email" htmlFor="email" error={errors.email?.message}>
                                   <Input id="email" type="email" {...register("email")} />
                              </FormField>
                         </div>

                         <FormField label="Alamat" htmlFor="address" error={errors.address?.message}>
                              <Textarea id="address" rows={2} {...register("address")} />
                         </FormField>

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