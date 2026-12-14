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
     VEHICLE_STATUSES,
     VEHICLE_STATUS_LABEL,
     vehicleSchema,
     type VehicleInput,
} from "@/lib/validations/vehicle";
import { saveVehicle } from "./actions";

export type VehicleFormData = VehicleInput & { id: string };

function toDefaults(vehicle?: VehicleFormData): VehicleInput {
     return {
          plate: vehicle?.plate ?? "",
          model: vehicle?.model ?? "",
          year: vehicle?.year ?? "",
          capacity: vehicle?.capacity ?? "",
          status: vehicle?.status ?? "TERSEDIA",
          taxDueDate: vehicle?.taxDueDate ?? "",
          stnkDueDate: vehicle?.stnkDueDate ?? "",
          kirDueDate: vehicle?.kirDueDate ?? "",
          insuranceDueDate: vehicle?.insuranceDueDate ?? "",
          notes: vehicle?.notes ?? "",
     };
}

/** `children` adalah tombol pemicu (Tambah atau Ubah). */
export function VehicleFormDialog({
     vehicle,
     children,
}: {
     vehicle?: VehicleFormData;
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
     } = useForm<VehicleInput>({
          resolver: zodResolver(vehicleSchema),
          defaultValues: toDefaults(vehicle),
     });

     const handleOpenChange = (next: boolean) => {
          if (next) {
               reset(toDefaults(vehicle));
               setServerError(null);
          }
          setOpen(next);
     };

     const onSubmit = (values: VehicleInput) => {
          setServerError(null);
          startTransition(async () => {
               const result = await saveVehicle(vehicle?.id ?? null, values);
               if (result.ok) setOpen(false);
               else setServerError(result.error);
          });
     };

     return (
          <Dialog open={open} onOpenChange={handleOpenChange}>
               <DialogTrigger asChild>{children}</DialogTrigger>
               <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogTitle>{vehicle ? "Ubah Kendaraan" : "Tambah Kendaraan"}</DialogTitle>
                    <DialogDescription className="mt-1">Plat dan model wajib diisi.</DialogDescription>

                    <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Plat" htmlFor="plate" error={errors.plate?.message}>
                                   <Input id="plate" autoFocus className="uppercase" {...register("plate")} />
                              </FormField>
                              <FormField label="Model" htmlFor="model" error={errors.model?.message}>
                                   <Input id="model" {...register("model")} />
                              </FormField>
                         </div>

                         <div className="grid gap-4 sm:grid-cols-3">
                              <FormField label="Tahun" htmlFor="year" error={errors.year?.message}>
                                   <Input id="year" inputMode="numeric" maxLength={4} {...register("year")} />
                              </FormField>
                              <FormField label="Kapasitas (kursi)" htmlFor="capacity" error={errors.capacity?.message}>
                                   <Input id="capacity" inputMode="numeric" maxLength={3} {...register("capacity")} />
                              </FormField>
                              <FormField label="Status" htmlFor="status" error={errors.status?.message}>
                                   <Select id="status" {...register("status")}>
                                        {VEHICLE_STATUSES.map((s) => (
                                             <option key={s} value={s}>
                                                  {VEHICLE_STATUS_LABEL[s]}
                                             </option>
                                        ))}
                                   </Select>
                              </FormField>
                         </div>

                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Jatuh tempo pajak" htmlFor="taxDueDate" error={errors.taxDueDate?.message}>
                                   <Input id="taxDueDate" type="date" {...register("taxDueDate")} />
                              </FormField>
                              <FormField label="Jatuh tempo STNK" htmlFor="stnkDueDate" error={errors.stnkDueDate?.message}>
                                   <Input id="stnkDueDate" type="date" {...register("stnkDueDate")} />
                              </FormField>
                              <FormField label="Jatuh tempo KIR" htmlFor="kirDueDate" error={errors.kirDueDate?.message}>
                                   <Input id="kirDueDate" type="date" {...register("kirDueDate")} />
                              </FormField>
                              <FormField label="Jatuh tempo asuransi" htmlFor="insuranceDueDate" error={errors.insuranceDueDate?.message}>
                                   <Input id="insuranceDueDate" type="date" {...register("insuranceDueDate")} />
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