"use client";

import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/data/form-field";
import { companySchema, type CompanyInput } from "@/lib/validations/company-setting";
import { saveCompanySetting } from "./actions";

export function CompanyForm({ initial }: { initial: CompanyInput }) {
     const [serverError, setServerError] = useState<string | null>(null);
     const [saved, setSaved] = useState(false);
     const [isPending, startTransition] = useTransition();

     const {
          register,
          handleSubmit,
          formState: { errors },
     } = useForm<CompanyInput>({
          resolver: zodResolver(companySchema),
          defaultValues: initial,
     });

     const onSubmit = (values: CompanyInput) => {
          setServerError(null);
          setSaved(false);
          startTransition(async () => {
               const result = await saveCompanySetting(values);
               if (result.ok) setSaved(true);
               else setServerError(result.error);
          });
     };

     return (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
               <FormField label="Nama perusahaan" htmlFor="name" error={errors.name?.message}>
                    <Input id="name" {...register("name")} />
               </FormField>

               <FormField label="Alamat" htmlFor="address" error={errors.address?.message}>
                    <Textarea id="address" rows={2} {...register("address")} />
               </FormField>

               <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Telepon / hotline" htmlFor="phone" error={errors.phone?.message}>
                         <Input id="phone" inputMode="tel" {...register("phone")} />
                    </FormField>
                    <FormField label="Email" htmlFor="email" error={errors.email?.message}>
                         <Input id="email" type="email" {...register("email")} />
                    </FormField>
                    <FormField label="Instagram" htmlFor="instagram" error={errors.instagram?.message}>
                         <Input id="instagram" placeholder="@namaakun" {...register("instagram")} />
                    </FormField>
                    <FormField label="Website" htmlFor="website" error={errors.website?.message}>
                         <Input id="website" {...register("website")} />
                    </FormField>
               </div>

               <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Nama pembuat invoice" htmlFor="invoiceMakerName" error={errors.invoiceMakerName?.message}>
                         <Input id="invoiceMakerName" {...register("invoiceMakerName")} />
                    </FormField>
                    <FormField label="Jabatan" htmlFor="invoiceMakerTitle" error={errors.invoiceMakerTitle?.message}>
                         <Input id="invoiceMakerTitle" placeholder="mis. Finance Dept." {...register("invoiceMakerTitle")} />
                    </FormField>
               </div>

               {serverError && (
                    <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">
                         {serverError}
                    </p>
               )}
               {saved && (
                    <p role="status" className="rounded-xl bg-emerald-100 px-3 py-2 text-sm text-emerald-700">
                         Pengaturan tersimpan.
                    </p>
               )}

               <div className="flex justify-end pt-2">
                    <Button type="submit" disabled={isPending}>
                         {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                         Simpan
                    </Button>
               </div>
          </form>
     );
}