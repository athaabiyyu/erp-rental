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
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/data/form-field";
import { formatRupiah } from "@/lib/format";
import { calcInvoiceTotals, parseRateToBp } from "@/lib/invoice-calc";
import {
     TAX_MODES,
     TAX_MODE_LABEL,
     createInvoiceSchema,
     type CreateInvoiceValues,
} from "@/lib/validations/invoice";
import { createInvoiceFromQuotation } from "./actions";

export function CreateInvoiceDialog({
     quotationId,
     quotationCode,
     subtotal,
     discount,
     defaultInvoiceDate,
     defaultDueDate,
     children,
}: {
     quotationId: string;
     quotationCode: string;
     /** BigInt dikirim sebagai string. */
     subtotal: string;
     discount: string;
     defaultInvoiceDate: string;
     defaultDueDate: string;
     children: React.ReactNode;
}) {
     const router = useRouter();
     const [open, setOpen] = useState(false);
     const [isPending, startTransition] = useTransition();
     const [serverError, setServerError] = useState<string | null>(null);

     const defaults: CreateInvoiceValues = {
          quotationId,
          invoiceDate: defaultInvoiceDate,
          dueDate: defaultDueDate,
          taxEnabled: false,
          taxRate: "",
          taxMode: "",
          notes: "",
     };

     const {
          register,
          handleSubmit,
          reset,
          watch,
          formState: { errors },
     } = useForm<CreateInvoiceValues>({
          resolver: zodResolver(createInvoiceSchema),
          defaultValues: defaults,
     });

     function handleOpenChange(next: boolean) {
          if (next) {
               reset(defaults);
               setServerError(null);
          }
          setOpen(next);
     }

     const taxEnabled = watch("taxEnabled");
     const rateBp = parseRateToBp(watch("taxRate") ?? "");
     const mode = TAX_MODES.find((m) => m === watch("taxMode"));
     const taxReady = taxEnabled && rateBp !== null && mode !== undefined;
     const totals = calcInvoiceTotals(
          BigInt(subtotal),
          BigInt(discount),
          taxReady ? { rateBp, mode } : null,
     );

     const onSubmit = handleSubmit((values) => {
          setServerError(null);
          startTransition(async () => {
               const result = await createInvoiceFromQuotation(values);
               if (!result.ok) {
                    setServerError(result.error);
                    return;
               }
               setOpen(false);
               router.push("/invoices/invoices");
               router.refresh();
          });
     });

     return (
          <Dialog open={open} onOpenChange={handleOpenChange}>
               <DialogTrigger asChild>{children}</DialogTrigger>
               <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogTitle>Buat Invoice dari {quotationCode}</DialogTitle>
                    <DialogDescription>
                         Item dan diskon disalin dari quotation. Invoice yang terbit tidak bisa diedit, hanya bisa di-void.
                    </DialogDescription>

                    <form onSubmit={onSubmit} className="mt-4 space-y-4">
                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Tanggal invoice" htmlFor="invoiceDate" error={errors.invoiceDate?.message}>
                                   <Input id="invoiceDate" type="date" {...register("invoiceDate")} />
                              </FormField>
                              <FormField label="Jatuh tempo" htmlFor="dueDate" error={errors.dueDate?.message}>
                                   <Input id="dueDate" type="date" {...register("dueDate")} />
                              </FormField>
                         </div>

                         <label className="flex items-center gap-2 text-sm">
                              <input type="checkbox" className="h-4 w-4" {...register("taxEnabled")} />
                              Invoice ini memakai PPN
                         </label>

                         {taxEnabled && (
                              <div className="grid gap-4 sm:grid-cols-2">
                                   <FormField label="Tarif PPN (%)" htmlFor="taxRate" error={errors.taxRate?.message}>
                                        <Input id="taxRate" inputMode="decimal" placeholder="Ketik tarif" {...register("taxRate")} />
                                   </FormField>
                                   <FormField label="Mode harga" htmlFor="taxMode" error={errors.taxMode?.message}>
                                        <Select id="taxMode" {...register("taxMode")}>
                                             <option value="">Pilih mode...</option>
                                             {TAX_MODES.map((m) => (
                                                  <option key={m} value={m}>
                                                       {TAX_MODE_LABEL[m]}
                                                  </option>
                                             ))}
                                        </Select>
                                   </FormField>
                              </div>
                         )}

                         <FormField label="Catatan" htmlFor="notes" error={errors.notes?.message}>
                              <Textarea id="notes" rows={3} {...register("notes")} />
                         </FormField>

                         <dl className="space-y-1 rounded-md border p-3 text-sm">
                              <div className="flex justify-between">
                                   <dt className="text-muted-foreground">Subtotal</dt>
                                   <dd className="tabular-nums">{formatRupiah(totals.subtotal)}</dd>
                              </div>
                              <div className="flex justify-between">
                                   <dt className="text-muted-foreground">Diskon</dt>
                                   <dd className="tabular-nums">- {formatRupiah(totals.discount)}</dd>
                              </div>
                              {taxReady && (
                                   <div className="flex justify-between">
                                        <dt className="text-muted-foreground">
                                             PPN {mode === "TERMASUK" ? "(sudah termasuk)" : "(ditambah)"}
                                        </dt>
                                        <dd className="tabular-nums">{formatRupiah(totals.taxAmount)}</dd>
                                   </div>
                              )}
                              <div className="flex justify-between border-t pt-2 font-semibold">
                                   <dt>Total invoice</dt>
                                   <dd className="tabular-nums">{formatRupiah(totals.total)}</dd>
                              </div>
                              {taxEnabled && !taxReady && (
                                   <p className="pt-1 text-xs text-muted-foreground">Isi tarif dan mode untuk melihat PPN.</p>
                              )}
                         </dl>

                         {serverError && <p className="text-sm text-destructive">{serverError}</p>}

                         <div className="flex justify-end gap-2">
                              <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
                                   Batal
                              </Button>
                              <Button type="submit" disabled={isPending}>
                                   {isPending ? "Membuat..." : "Buat invoice"}
                              </Button>
                         </div>
                    </form>
               </DialogContent>
          </Dialog>
     );
}