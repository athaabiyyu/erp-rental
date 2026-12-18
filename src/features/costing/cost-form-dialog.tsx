"use client";

import { useState, useTransition, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/data/form-field";
import { todayJakartaInput } from "@/lib/date-input";
import {
     COST_CATEGORIES,
     COST_CATEGORY_LABEL,
     COST_STATUSES,
     COST_STATUS_LABEL,
     costSchema,
     type CostValues,
} from "@/lib/validations/cost";
import type { BankOption } from "@/features/payments/types";
import { createCost, updateCost } from "./actions";
import type { CostRow, VendorOption } from "./queries";

function defaults(cost?: CostRow): CostValues {
     if (cost) {
          return {
               category: cost.category,
               description: cost.description,
               amount: cost.amount,
               costDate: cost.costDate,
               dueDate: cost.dueDate,
               status: cost.status,
               vendorId: cost.vendorId,
               paidDate: cost.paidDate,
               bankAccountId: cost.bankAccountId,
               notes: cost.notes,
          };
     }
     const today = todayJakartaInput();
     return {
          category: "BBM",
          description: "",
          amount: "",
          costDate: today,
          dueDate: "",
          status: "LUNAS",
          vendorId: "",
          paidDate: today,
          bankAccountId: "",
          notes: "",
     };
}

export function CostFormDialog({
     bookingId,
     cost,
     vendors,
     banks,
     children,
}: {
     bookingId: string;
     cost?: CostRow;
     vendors: VendorOption[];
     banks: BankOption[];
     children: ReactNode;
}) {
     const [open, setOpen] = useState(false);
     const [serverError, setServerError] = useState<string | null>(null);
     const [pending, startTransition] = useTransition();

     const form = useForm<CostValues>({
          resolver: zodResolver(costSchema),
          defaultValues: defaults(cost),
     });
     const { register, handleSubmit, reset, watch, formState } = form;
     const { errors } = formState;
     const status = watch("status");

     // Vendor lama yang sudah nonaktif tetap muncul saat mengubah biaya.
     const vendorOptions =
          cost && cost.vendorId && !vendors.some((v) => v.id === cost.vendorId)
               ? [...vendors, { id: cost.vendorId, name: `${cost.vendorName} (nonaktif)` }]
               : vendors;

     function handleOpenChange(next: boolean) {
          setOpen(next);
          if (next) {
               reset(defaults(cost));
               setServerError(null);
          }
     }

     function onSubmit(values: CostValues) {
          setServerError(null);
          startTransition(async () => {
               const res = cost ? await updateCost(cost.id, values) : await createCost(bookingId, values);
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
               <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogTitle>{cost ? "Ubah Biaya" : "Tambah Biaya"}</DialogTitle>
                    <DialogDescription>Biaya aktual untuk booking ini. Bukti berupa catatan teks.</DialogDescription>

                    <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Kategori" htmlFor="category" error={errors.category?.message}>
                                   <Select id="category" {...register("category")}>
                                        {COST_CATEGORIES.map((c) => (
                                             <option key={c} value={c}>
                                                  {COST_CATEGORY_LABEL[c]}
                                             </option>
                                        ))}
                                   </Select>
                              </FormField>
                              <FormField label="Tanggal biaya" htmlFor="costDate" error={errors.costDate?.message}>
                                   <Input id="costDate" type="date" {...register("costDate")} />
                              </FormField>
                         </div>

                         {status === "UTANG" && (
                              <FormField label="Tanggal jatuh tempo" htmlFor="dueDate" error={errors.dueDate?.message}>
                                   <Input id="dueDate" type="date" {...register("dueDate")} />
                              </FormField>
                         )}

                         <FormField label="Deskripsi" htmlFor="description" error={errors.description?.message}>
                              <Input id="description" placeholder="mis. Solar Surabaya-Jakarta" {...register("description")} />
                         </FormField>

                         <FormField label="Jumlah (Rp)" htmlFor="amount" error={errors.amount?.message}>
                              <Input id="amount" inputMode="numeric" placeholder="mis. 350000 (angka saja)" {...register("amount")} />
                         </FormField>

                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Status" htmlFor="status" error={errors.status?.message}>
                                   <Select id="status" {...register("status")}>
                                        {COST_STATUSES.map((s) => (
                                             <option key={s} value={s}>
                                                  {COST_STATUS_LABEL[s]}
                                             </option>
                                        ))}
                                   </Select>
                              </FormField>
                              <FormField
                                   label={status === "UTANG" ? "Vendor (wajib)" : "Vendor (opsional)"}
                                   htmlFor="vendorId"
                                   error={errors.vendorId?.message}
                              >
                                   <Select id="vendorId" {...register("vendorId")}>
                                        <option value="">- Tanpa vendor -</option>
                                        {vendorOptions.map((v) => (
                                             <option key={v.id} value={v.id}>
                                                  {v.name}
                                             </option>
                                        ))}
                                   </Select>
                              </FormField>
                         </div>

                         {status === "LUNAS" && (
                              <div className="grid gap-4 sm:grid-cols-2">
                                   <FormField label="Tanggal bayar" htmlFor="paidDate" error={errors.paidDate?.message}>
                                        <Input id="paidDate" type="date" {...register("paidDate")} />
                                   </FormField>
                                   <FormField label="Dibayar dari rekening (opsional)" htmlFor="bankAccountId" error={errors.bankAccountId?.message}>
                                        <Select id="bankAccountId" {...register("bankAccountId")}>
                                             <option value="">- Tidak dicatat -</option>
                                             {banks.map((b) => (
                                                  <option key={b.id} value={b.id}>
                                                       {b.label}
                                                  </option>
                                             ))}
                                        </Select>
                                   </FormField>
                              </div>
                         )}

                         <FormField label="Catatan / bukti (opsional)" htmlFor="notes" error={errors.notes?.message}>
                              <Textarea id="notes" rows={3} {...register("notes")} />
                         </FormField>

                         {serverError && <p className="text-sm text-red-600">{serverError}</p>}

                         <div className="flex justify-end gap-2">
                              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                   Batal
                              </Button>
                              <Button type="submit" disabled={pending}>
                                   {pending ? "Menyimpan..." : "Simpan"}
                              </Button>
                         </div>
                    </form>
               </DialogContent>
          </Dialog>
     );
}