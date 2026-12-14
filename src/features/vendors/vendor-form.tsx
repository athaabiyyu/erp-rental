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
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/data/form-field";
import {
     vendorSchema,
     vendorTypeLabels,
     vendorTypes,
     type VendorInput,
     type VendorTypeValue,
} from "@/lib/validations/vendor";
import { saveVendor } from "./actions";

export type VendorFormData = {
     id: string;
     name: string;
     type: VendorTypeValue;
     phone: string | null;
     address: string | null;
     notes: string | null;
};

function toDefaults(vendor?: VendorFormData): VendorInput {
     return {
          name: vendor?.name ?? "",
          type: vendor?.type ?? "TRANSPORTASI",
          phone: vendor?.phone ?? "",
          address: vendor?.address ?? "",
          notes: vendor?.notes ?? "",
     };
}

/** `children` adalah tombol pemicu (Tambah atau Ubah). */
export function VendorFormDialog({
     vendor,
     children,
}: {
     vendor?: VendorFormData;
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
     } = useForm<VendorInput>({
          resolver: zodResolver(vendorSchema),
          defaultValues: toDefaults(vendor),
     });

     const handleOpenChange = (next: boolean) => {
          if (next) {
               reset(toDefaults(vendor));
               setServerError(null);
          }
          setOpen(next);
     };

     const onSubmit = (values: VendorInput) => {
          setServerError(null);
          startTransition(async () => {
               const result = await saveVendor(vendor?.id ?? null, values);
               if (result.ok) setOpen(false);
               else setServerError(result.error);
          });
     };

     return (
          <Dialog open={open} onOpenChange={handleOpenChange}>
               <DialogTrigger asChild>{children}</DialogTrigger>
               <DialogContent>
                    <DialogTitle>{vendor ? "Ubah Vendor" : "Tambah Vendor"}</DialogTitle>
                    <DialogDescription className="mt-1">
                         Hotel, transportasi, atau penyedia wisata yang bekerja sama.
                    </DialogDescription>

                    <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
                         <FormField label="Nama" htmlFor="name" error={errors.name?.message}>
                              <Input id="name" autoFocus {...register("name")} />
                         </FormField>

                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Tipe" htmlFor="type" error={errors.type?.message}>
                                   <Select id="type" {...register("type")}>
                                        {vendorTypes.map((type) => (
                                             <option key={type} value={type}>
                                                  {vendorTypeLabels[type]}
                                             </option>
                                        ))}
                                   </Select>
                              </FormField>
                              <FormField label="Telepon" htmlFor="phone" error={errors.phone?.message}>
                                   <Input id="phone" inputMode="tel" {...register("phone")} />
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