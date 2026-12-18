"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, Check, Eye, Globe, Instagram, Mail, MapPin, Phone, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/data/form-field";
import { companySchema, type CompanyInput } from "@/lib/validations/company-setting";
import { saveCompanySetting } from "./actions";

type PreviewDocument = "Invoice" | "Quotation";

function SettingsSection({
     title,
     description,
     children,
}: {
     title: string;
     description: string;
     children: ReactNode;
}) {
     return (
          <Card className="p-5 sm:p-6">
               <div className="border-b pb-3">
                    <h2 className="font-display text-base font-semibold">{title}</h2>
                    <p className="mt-1 text-xs text-muted-foreground">{description}</p>
               </div>
               <div className="space-y-4 pt-4">{children}</div>
          </Card>
     );
}

export function CompanyForm({ initial }: { initial: CompanyInput }) {
     const [serverError, setServerError] = useState<string | null>(null);
     const [saved, setSaved] = useState(false);
     const [isPending, startTransition] = useTransition();
     const [previewDocument, setPreviewDocument] = useState<PreviewDocument>("Invoice");

     const {
          register,
          handleSubmit,
          reset,
          watch,
          formState: { errors },
     } = useForm<CompanyInput>({
          resolver: zodResolver(companySchema),
          defaultValues: initial,
     });
     const values = watch();
     const companyName = values.name?.trim() || "Nama perusahaan";
     const documentNumber = previewDocument === "Invoice" ? "INV/2026/12/042" : "QUO/2026/12/018";

     const onSubmit = (values: CompanyInput) => {
          setServerError(null);
          setSaved(false);
          startTransition(async () => {
               const result = await saveCompanySetting(values);
               if (result.ok) setSaved(true);
               else setServerError(result.error);
          });
     };

     const onReset = () => {
          reset(initial);
          setServerError(null);
          setSaved(false);
     };

     return (
          <form
               onSubmit={handleSubmit(onSubmit)}
               className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(340px,0.9fr)]"
               noValidate
          >
               <div className="space-y-4">
                    <SettingsSection
                         title="Identitas Perusahaan"
                         description="Nama resmi dan alamat lengkap yang muncul di bagian atas dokumen."
                    >
                         <FormField label="Nama perusahaan" htmlFor="name" error={errors.name?.message}>
                              <Input id="name" {...register("name")} />
                         </FormField>
                         <FormField label="Alamat" htmlFor="address" error={errors.address?.message}>
                              <Textarea id="address" rows={2} {...register("address")} />
                         </FormField>
                    </SettingsSection>

                    <SettingsSection
                         title="Kontak & Media Sosial"
                         description="Saluran komunikasi resmi agar klien mudah menghubungi tim Anda."
                    >
                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Telepon / hotline" htmlFor="phone" error={errors.phone?.message}>
                                   <div className="relative">
                                        <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <Input id="phone" inputMode="tel" className="pl-9" {...register("phone")} />
                                   </div>
                              </FormField>
                              <FormField label="Email" htmlFor="email" error={errors.email?.message}>
                                   <div className="relative">
                                        <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <Input id="email" type="email" className="pl-9" {...register("email")} />
                                   </div>
                              </FormField>
                              <FormField label="Instagram" htmlFor="instagram" error={errors.instagram?.message}>
                                   <div className="relative">
                                        <Instagram className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <Input id="instagram" placeholder="@namaakun" className="pl-9" {...register("instagram")} />
                                   </div>
                              </FormField>
                              <FormField label="Website" htmlFor="website" error={errors.website?.message}>
                                   <div className="relative">
                                        <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                                        <Input id="website" className="pl-9" {...register("website")} />
                                   </div>
                              </FormField>
                         </div>
                    </SettingsSection>

                    <SettingsSection
                         title="Penanggung Jawab Dokumen"
                         description="Identitas pembuat dan penanda tangan default pada invoice maupun quotation."
                    >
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

                         <div className="flex flex-wrap justify-end gap-2 border-t pt-4">
                              <Button type="button" variant="outline" onClick={onReset}>
                                   <RotateCcw className="h-4 w-4" />
                                   Reset
                              </Button>
                              <Button type="submit" disabled={isPending}>
                                   <Check className="h-4 w-4" />
                                   {isPending ? "Menyimpan..." : "Simpan pengaturan"}
                              </Button>
                         </div>
                    </SettingsSection>
               </div>

               <aside className="self-start xl:sticky xl:top-24">
                    <Card className="border-0 bg-muted/70 p-4 shadow-none sm:p-5">
                         <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                              <h2 className="flex items-center gap-2 font-display text-sm font-semibold">
                                   <Eye className="h-4 w-4 text-primary" />
                                   Pratinjau Kop Dokumen
                              </h2>
                              <div className="inline-flex rounded-lg bg-background p-1" aria-label="Jenis pratinjau">
                                   {(["Invoice", "Quotation"] as const).map((document) => (
                                        <button
                                             key={document}
                                             type="button"
                                             onClick={() => setPreviewDocument(document)}
                                             aria-pressed={previewDocument === document}
                                             className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                                                  previewDocument === document
                                                       ? "bg-card text-foreground shadow-sm"
                                                       : "text-muted-foreground hover:text-foreground"
                                             }`}
                                        >
                                             {document}
                                        </button>
                                   ))}
                              </div>
                         </div>

                         <div className="rounded-xl border bg-card p-4 shadow-sm sm:p-5">
                              <div className="flex items-start justify-between gap-3">
                                   <div className="flex min-w-0 items-start gap-2.5">
                                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-primary-foreground">
                                             {companyName.charAt(0).toUpperCase() || <Building2 className="h-4 w-4" />}
                                        </span>
                                        <div className="min-w-0">
                                             <p className="font-display text-sm font-semibold leading-tight">{companyName}</p>
                                             <p className="mt-1 line-clamp-2 text-[10px] leading-relaxed text-muted-foreground">
                                                  {values.address || "Alamat perusahaan"}
                                             </p>
                                        </div>
                                   </div>
                                   <div className="shrink-0 text-right">
                                        <p className="text-[10px] font-semibold tracking-wide text-primary">{previewDocument.toUpperCase()}</p>
                                        <p className="mt-1 font-mono text-[9px] text-muted-foreground">{documentNumber}</p>
                                   </div>
                              </div>

                              <div className="my-3 grid grid-cols-2 gap-x-3 gap-y-1.5 border-y py-3 text-[9px] text-muted-foreground">
                                   <p className="flex min-w-0 items-center gap-1.5">
                                        <Phone className="h-3 w-3 shrink-0" />
                                        <span className="truncate">{values.phone || "Telepon perusahaan"}</span>
                                   </p>
                                   <p className="flex min-w-0 items-center gap-1.5">
                                        <Mail className="h-3 w-3 shrink-0" />
                                        <span className="truncate">{values.email || "Email perusahaan"}</span>
                                   </p>
                                   <p className="flex min-w-0 items-center gap-1.5">
                                        <Globe className="h-3 w-3 shrink-0" />
                                        <span className="truncate">{values.website || "Website"}</span>
                                   </p>
                                   <p className="flex min-w-0 items-center gap-1.5">
                                        <Instagram className="h-3 w-3 shrink-0" />
                                        <span className="truncate">{values.instagram || "Instagram"}</span>
                                   </p>
                              </div>

                              <div className="space-y-2.5 text-[10px]">
                                   <div className="flex justify-between gap-3">
                                        <span>Layanan Pengembangan Sistem ERP</span>
                                        <span className="shrink-0 font-mono">Rp 12.500.000</span>
                                   </div>
                                   <div className="flex justify-between gap-3">
                                        <span>Pemeliharaan Server Bulanan</span>
                                        <span className="shrink-0 font-mono">Rp 1.500.000</span>
                                   </div>
                              </div>

                              <div className="mt-6 flex items-end justify-between gap-3 text-[9px]">
                                   <div className="flex items-center gap-1 text-muted-foreground">
                                        <MapPin className="h-3 w-3" />
                                        <span>Dokumen perusahaan</span>
                                   </div>
                                   <div className="text-right">
                                        <p className="text-muted-foreground">Hormat kami,</p>
                                        <p className="mt-1 font-semibold">{values.invoiceMakerName || "Nama penanggung jawab"}</p>
                                        <p className="text-muted-foreground">{values.invoiceMakerTitle || "Jabatan"}</p>
                                   </div>
                              </div>
                         </div>
                         <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
                              Setiap perubahan pada formulir langsung memperbarui pratinjau kop surat ini.
                         </p>
                    </Card>
               </aside>
          </form>
     );
}