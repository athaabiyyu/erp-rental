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
import { serviceSchema, type ServiceValues } from "@/lib/validations/service";
import { createService, updateService } from "./service-actions";
import type { VehicleOption } from "./queries";
import type { ServiceRow, ServiceVendorOption } from "./service-queries";

function defaults(service?: ServiceRow, defaultVehicleId?: string): ServiceValues {
     if (service) {
          return {
               vehicleId: service.vehicleId,
               serviceDate: service.serviceDate,
               description: service.description,
               amount: service.amount,
               odometerKm: service.odometerKm,
               vendorId: service.vendorId,
               nextServiceDate: service.nextServiceDate,
               notes: service.notes,
          };
     }
     return {
          vehicleId: defaultVehicleId ?? "",
          serviceDate: todayJakartaInput(),
          description: "",
          amount: "",
          odometerKm: "",
          vendorId: "",
          nextServiceDate: "",
          notes: "",
     };
}

export function ServiceFormDialog({
     service,
     defaultVehicleId,
     vehicles,
     vendors,
     children,
}: {
     service?: ServiceRow;
     defaultVehicleId?: string;
     vehicles: VehicleOption[];
     vendors: ServiceVendorOption[];
     children: ReactNode;
}) {
     const [open, setOpen] = useState(false);
     const [serverError, setServerError] = useState<string | null>(null);
     const [pending, startTransition] = useTransition();

     const form = useForm<ServiceValues>({
          resolver: zodResolver(serviceSchema),
          defaultValues: defaults(service, defaultVehicleId),
     });
     const { register, handleSubmit, reset, formState } = form;
     const { errors } = formState;

     // Bengkel lama yang sudah nonaktif tetap muncul saat mengubah catatan servis.
     const vendorOptions =
          service && service.vendorId && !vendors.some((v) => v.id === service.vendorId)
               ? [...vendors, { id: service.vendorId, name: `${service.vendorName} (nonaktif)` }]
               : vendors;

     function handleOpenChange(next: boolean) {
          setOpen(next);
          if (next) {
               reset(defaults(service, defaultVehicleId));
               setServerError(null);
          }
     }

     function onSubmit(values: ServiceValues) {
          setServerError(null);
          startTransition(async () => {
               const res = service ? await updateService(service.id, values) : await createService(values);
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
                    <DialogTitle>{service ? "Ubah Servis" : "Tambah Servis"}</DialogTitle>
                    <DialogDescription>Catat servis atau perawatan kendaraan. Isi biaya 0 untuk servis garansi.</DialogDescription>

                    <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
                         <FormField label="Kendaraan" htmlFor="sv-vehicleId" error={errors.vehicleId?.message}>
                              <Select id="sv-vehicleId" {...register("vehicleId")}>
                                   <option value="">- Pilih kendaraan -</option>
                                   {vehicles.map((v) => (
                                        <option key={v.id} value={v.id}>
                                             {v.label}
                                        </option>
                                   ))}
                              </Select>
                         </FormField>

                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Tanggal servis" htmlFor="sv-serviceDate" error={errors.serviceDate?.message}>
                                   <Input id="sv-serviceDate" type="date" {...register("serviceDate")} />
                              </FormField>
                              <FormField label="Servis berikutnya (opsional)" htmlFor="sv-next" error={errors.nextServiceDate?.message}>
                                   <Input id="sv-next" type="date" {...register("nextServiceDate")} />
                              </FormField>
                         </div>

                         <FormField label="Deskripsi" htmlFor="sv-description" error={errors.description?.message}>
                              <Input id="sv-description" placeholder="mis. Ganti oli dan filter" {...register("description")} />
                         </FormField>

                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Biaya (Rp)" htmlFor="sv-amount" error={errors.amount?.message}>
                                   <Input id="sv-amount" inputMode="numeric" placeholder="angka saja, 0 bila garansi" {...register("amount")} />
                              </FormField>
                              <FormField label="Odometer km (opsional)" htmlFor="sv-odometer" error={errors.odometerKm?.message}>
                                   <Input id="sv-odometer" inputMode="numeric" placeholder="mis. 45000" {...register("odometerKm")} />
                              </FormField>
                         </div>

                         <FormField label="Bengkel (opsional)" htmlFor="sv-vendorId" error={errors.vendorId?.message}>
                              <Select id="sv-vendorId" {...register("vendorId")}>
                                   <option value="">- Tanpa bengkel -</option>
                                   {vendorOptions.map((v) => (
                                        <option key={v.id} value={v.id}>
                                             {v.name}
                                        </option>
                                   ))}
                              </Select>
                         </FormField>

                         <FormField label="Catatan (opsional)" htmlFor="sv-notes" error={errors.notes?.message}>
                              <Textarea id="sv-notes" rows={2} {...register("notes")} />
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