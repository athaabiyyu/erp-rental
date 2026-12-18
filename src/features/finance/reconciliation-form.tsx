"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/data/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { todayJakartaInput } from "@/lib/date-input";
import { reconciliationSchema, type ReconciliationValues } from "@/lib/validations/finance";
import { createReconciliation } from "./reconciliation-actions";

type AccountOption = { id: string; label: string };

function defaults(): ReconciliationValues {
     const today = todayJakartaInput();
     return {
          bankAccountId: "",
          periodStart: `${today.slice(0, 8)}01`,
          periodEnd: today,
          statementBalance: "",
          notes: "",
     };
}

export function FinanceReconciliationForm({ accounts }: { accounts: AccountOption[] }) {
     const router = useRouter();
     const [error, setError] = useState<string | null>(null);
     const [pending, startTransition] = useTransition();
     const form = useForm<ReconciliationValues>({
          resolver: zodResolver(reconciliationSchema),
          defaultValues: defaults(),
     });
     const { register, handleSubmit, formState: { errors } } = form;

     function onSubmit(values: ReconciliationValues) {
          setError(null);
          startTransition(async () => {
               const result = await createReconciliation(values);
               if (!result.ok) {
                    setError(result.error);
                    return;
               }
               router.push(`/finance/reconciliation/${result.reconciliationId}`);
          });
     }

     return (
          <form onSubmit={handleSubmit(onSubmit)} className="max-w-2xl space-y-4 rounded-2xl border bg-card p-5">
               <FormField label="Rekening" htmlFor="reconcile-account" error={errors.bankAccountId?.message}>
                    <Select id="reconcile-account" {...register("bankAccountId")}>
                         <option value="">Pilih rekening</option>
                         {accounts.map((account) => <option key={account.id} value={account.id}>{account.label}</option>)}
                    </Select>
               </FormField>
               <div className="grid gap-4 sm:grid-cols-2">
                    <FormField label="Tanggal awal periode" htmlFor="reconcile-from" error={errors.periodStart?.message}>
                         <Input id="reconcile-from" type="date" {...register("periodStart")} />
                    </FormField>
                    <FormField label="Tanggal akhir periode" htmlFor="reconcile-to" error={errors.periodEnd?.message}>
                         <Input id="reconcile-to" type="date" {...register("periodEnd")} />
                    </FormField>
               </div>
               <FormField
                    label="Saldo akhir menurut rekening koran (Rp)"
                    htmlFor="reconcile-statement-balance"
                    error={errors.statementBalance?.message}
               >
                    <Input
                         id="reconcile-statement-balance"
                         inputMode="numeric"
                         placeholder="Angka bulat, boleh minus"
                         {...register("statementBalance")}
                    />
               </FormField>
               <p className="text-xs text-muted-foreground">
                    Selisih dihitung sebagai saldo rekening koran dikurangi saldo sistem sampai tanggal akhir periode.
               </p>
               <FormField label="Catatan (opsional)" htmlFor="reconcile-notes" error={errors.notes?.message}>
                    <Textarea id="reconcile-notes" rows={3} {...register("notes")} />
               </FormField>
               {accounts.length === 0 && (
                    <p className="text-sm text-destructive">Belum ada rekening aktif untuk direkonsiliasi.</p>
               )}
               {error && <p className="text-sm text-destructive">{error}</p>}
               <div className="flex justify-end">
                    <Button type="submit" disabled={pending || accounts.length === 0}>
                         {pending ? "Menyimpan..." : "Buat rekonsiliasi"}
                    </Button>
               </div>
          </form>
     );
}
