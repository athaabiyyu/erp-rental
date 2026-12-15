"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useFieldArray, useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/data/form-field";
import { formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
     formItemAmount,
     quotationSchema,
     summarizeForm,
     type QuotationFormValues,
} from "@/lib/validations/quotation";
import { saveQuotation } from "./actions";

export type BookingOption = {
     id: string;
     label: string;
     startDate: string;
     endDate: string;
     destination: string;
};

const EMPTY_ITEM = { description: "", qty: "1", unitPrice: "" };

function GroupFields({
     form,
     index,
     canRemove,
     onRemove,
}: {
     form: UseFormReturn<QuotationFormValues>;
     index: number;
     canRemove: boolean;
     onRemove: () => void;
}) {
     const {
          register,
          control,
          watch,
          formState: { errors },
     } = form;
     const items = useFieldArray({ control, name: `groups.${index}.items` });
     const groupErrors = errors.groups?.[index];
     const watchedItems = watch(`groups.${index}.items`);

     return (
          <Card className="space-y-4 p-4">
               <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Kelompok {index + 1}</h3>
                    {canRemove && (
                         <Button type="button" variant="ghost" size="sm" onClick={onRemove}>
                              <Trash2 className="h-4 w-4" />
                              Hapus kelompok
                         </Button>
                    )}
               </div>

               <div className="grid gap-4 sm:grid-cols-2">
                    <FormField
                         label="Periode awal"
                         htmlFor={`groups.${index}.periodStart`}
                         error={groupErrors?.periodStart?.message}
                    >
                         <Input id={`groups.${index}.periodStart`} type="date" {...register(`groups.${index}.periodStart`)} />
                    </FormField>
                    <FormField
                         label="Periode akhir"
                         htmlFor={`groups.${index}.periodEnd`}
                         error={groupErrors?.periodEnd?.message}
                    >
                         <Input id={`groups.${index}.periodEnd`} type="date" {...register(`groups.${index}.periodEnd`)} />
                    </FormField>
                    <FormField
                         label="Nama layanan"
                         htmlFor={`groups.${index}.serviceName`}
                         error={groupErrors?.serviceName?.message}
                    >
                         <Input
                              id={`groups.${index}.serviceName`}
                              placeholder="Contoh: Sewa Avanza"
                              {...register(`groups.${index}.serviceName`)}
                         />
                    </FormField>
                    <FormField label="Rute" htmlFor={`groups.${index}.route`} error={groupErrors?.route?.message}>
                         <Input
                              id={`groups.${index}.route`}
                              placeholder="Contoh: Bandara Malang - Surabaya"
                              {...register(`groups.${index}.route`)}
                         />
                    </FormField>
               </div>

               <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">
                         Baris rincian (Qty = jumlah rute atau unit layanan)
                    </p>
                    {items.fields.map((field, j) => {
                         const itemErrors = groupErrors?.items?.[j];
                         const message =
                              itemErrors?.description?.message ?? itemErrors?.qty?.message ?? itemErrors?.unitPrice?.message;
                         const amount = formItemAmount(watchedItems?.[j] ?? EMPTY_ITEM);
                         return (
                              <div key={field.id} className="space-y-1">
                                   <div className="grid gap-2 sm:grid-cols-[1fr_5rem_9rem_8rem_auto] sm:items-center">
                                        <Input
                                             aria-label="Deskripsi"
                                             placeholder="Deskripsi (mis. Start : Bandara Malang - Sby)"
                                             {...register(`groups.${index}.items.${j}.description`)}
                                        />
                                        <Input
                                             aria-label="Qty"
                                             placeholder="Qty"
                                             inputMode="numeric"
                                             {...register(`groups.${index}.items.${j}.qty`)}
                                        />
                                        <Input
                                             aria-label="Harga satuan"
                                             placeholder="Harga satuan"
                                             inputMode="numeric"
                                             {...register(`groups.${index}.items.${j}.unitPrice`)}
                                        />
                                        <p className="text-right text-sm tabular-nums">{formatRupiah(amount)}</p>
                                        <Button
                                             type="button"
                                             variant="ghost"
                                             size="sm"
                                             aria-label="Hapus baris"
                                             disabled={items.fields.length === 1}
                                             onClick={() => items.remove(j)}
                                        >
                                             <Trash2 className="h-4 w-4" />
                                        </Button>
                                   </div>
                                   {message && <p className="text-xs text-destructive">{message}</p>}
                              </div>
                         );
                    })}
                    {groupErrors?.items?.message && (
                         <p className="text-xs text-destructive">{groupErrors.items.message}</p>
                    )}
                    {groupErrors?.items?.root?.message && (
                         <p className="text-xs text-destructive">{groupErrors.items.root.message}</p>
                    )}
                    <Button type="button" variant="outline" size="sm" onClick={() => items.append(EMPTY_ITEM)}>
                         <Plus className="h-4 w-4" />
                         Tambah baris
                    </Button>
               </div>
          </Card>
     );
}

export function QuotationForm({
     initialValues,
     quotationId,
     bookings,
}: {
     initialValues: QuotationFormValues;
     quotationId?: string;
     bookings: BookingOption[];
}) {
     const router = useRouter();
     const [isPending, startTransition] = useTransition();
     const [serverError, setServerError] = useState<string | null>(null);

     const form = useForm<QuotationFormValues>({
          resolver: zodResolver(quotationSchema),
          defaultValues: initialValues,
     });
     const {
          register,
          control,
          handleSubmit,
          watch,
          getValues,
          setValue,
          formState: { errors },
     } = form;
     const groupsArray = useFieldArray({ control, name: "groups" });

     const summary = summarizeForm({
          groups: watch("groups") ?? [],
          discount: watch("discount") ?? "",
     });

     function handleBookingChange(bookingId: string) {
          if (quotationId) return;
          const booking = bookings.find((b) => b.id === bookingId);
          const first = getValues("groups.0");
          if (!booking || !first) return;
          if (!first.periodStart && !first.periodEnd && !first.route) {
               setValue("groups.0.periodStart", booking.startDate);
               setValue("groups.0.periodEnd", booking.endDate);
               setValue("groups.0.route", booking.destination);
          }
     }

     const onSubmit = handleSubmit((values) => {
          setServerError(null);
          startTransition(async () => {
               const result = await saveQuotation(quotationId ?? null, values);
               if (!result.ok) {
                    setServerError(result.error);
                    return;
               }
               router.push("/invoices/quotations");
               router.refresh();
          });
     });

     return (
          <form onSubmit={onSubmit} className="space-y-6">
               <Card className="space-y-4 p-4">
                    <FormField label="Booking" htmlFor="bookingId" error={errors.bookingId?.message}>
                         <Select
                              id="bookingId"
                              {...register("bookingId", { onChange: (e) => handleBookingChange(e.target.value) })}
                         >
                              <option value="">Pilih booking...</option>
                              {bookings.map((b) => (
                                   <option key={b.id} value={b.id}>
                                        {b.label}
                                   </option>
                              ))}
                         </Select>
                    </FormField>
                    <div className="grid gap-4 sm:grid-cols-2">
                         <FormField label="Tanggal quotation" htmlFor="quotationDate" error={errors.quotationDate?.message}>
                              <Input id="quotationDate" type="date" {...register("quotationDate")} />
                         </FormField>
                         <FormField label="Berlaku sampai" htmlFor="validUntil" error={errors.validUntil?.message}>
                              <Input id="validUntil" type="date" {...register("validUntil")} />
                         </FormField>
                    </div>
               </Card>

               <div className="space-y-4">
                    {groupsArray.fields.map((field, index) => (
                         <GroupFields
                              key={field.id}
                              form={form}
                              index={index}
                              canRemove={groupsArray.fields.length > 1}
                              onRemove={() => groupsArray.remove(index)}
                         />
                    ))}
                    {(errors.groups?.message || errors.groups?.root?.message) && (
                         <p className="text-sm text-destructive">{errors.groups?.message ?? errors.groups?.root?.message}</p>
                    )}
                    <Button
                         type="button"
                         variant="outline"
                         onClick={() =>
                              groupsArray.append({
                                   periodStart: "",
                                   periodEnd: "",
                                   serviceName: "",
                                   route: "",
                                   items: [EMPTY_ITEM],
                              })
                         }
                    >
                         <Plus className="h-4 w-4" />
                         Tambah kelompok
                    </Button>
               </div>

               <Card className="space-y-4 p-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                         <FormField label="Diskon (Rp)" htmlFor="discount" error={errors.discount?.message}>
                              <Input id="discount" inputMode="numeric" placeholder="0" {...register("discount")} />
                         </FormField>
                         <FormField label="Catatan" htmlFor="notes" error={errors.notes?.message}>
                              <Textarea id="notes" rows={3} {...register("notes")} />
                         </FormField>
                    </div>
                    <dl className="space-y-1 text-sm">
                         <div className="flex justify-between">
                              <dt className="text-muted-foreground">Subtotal</dt>
                              <dd className="tabular-nums">{formatRupiah(summary.subtotal)}</dd>
                         </div>
                         <div className="flex justify-between">
                              <dt className="text-muted-foreground">Diskon</dt>
                              <dd className="tabular-nums">- {formatRupiah(summary.discount)}</dd>
                         </div>
                         <div className="flex justify-between border-t pt-2 text-base font-semibold">
                              <dt>Total</dt>
                              <dd className="tabular-nums">{formatRupiah(summary.total)}</dd>
                         </div>
                    </dl>
               </Card>

               {serverError && <p className="text-sm text-destructive">{serverError}</p>}

               <div className="flex justify-end gap-2">
                    <Link href="/invoices/quotations" className={cn(buttonVariants({ variant: "outline" }))}>
                         Batal
                    </Link>
                    <Button type="submit" disabled={isPending}>
                         {isPending ? "Menyimpan..." : "Simpan quotation"}
                    </Button>
               </div>
          </form>
     );
}