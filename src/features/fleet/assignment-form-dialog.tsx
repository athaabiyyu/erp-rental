"use client";

import { useState, useTransition, type ChangeEvent, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/data/form-field";
import { assignmentSchema, type AssignmentValues } from "@/lib/validations/assignment";
import { createAssignment, updateAssignment } from "./actions";
import type { AssignmentRow, BookingOption, DriverOption, VehicleOption } from "./queries";

function defaults(a?: AssignmentRow): AssignmentValues {
     if (a) {
          return {
               bookingId: a.bookingId,
               vehicleId: a.vehicleId,
               driverId: a.driverId,
               startDate: a.startDate,
               endDate: a.endDate,
               notes: a.notes,
          };
     }
     return { bookingId: "", vehicleId: "", driverId: "", startDate: "", endDate: "", notes: "" };
}

export function AssignmentFormDialog({
     assignment,
     bookings,
     vehicles,
     drivers,
     children,
}: {
     assignment?: AssignmentRow;
     bookings: BookingOption[];
     vehicles: VehicleOption[];
     drivers: DriverOption[];
     children: ReactNode;
}) {
     const [open, setOpen] = useState(false);
     const [serverError, setServerError] = useState<string | null>(null);
     const [pending, startTransition] = useTransition();

     const form = useForm<AssignmentValues>({
          resolver: zodResolver(assignmentSchema),
          defaultValues: defaults(assignment),
     });
     const { register, handleSubmit, reset, setValue, formState } = form;
     const { errors } = formState;

     // Kendaraan atau driver lama yang sudah tidak tersedia tetap muncul saat mengubah.
     const vehicleOptions =
          assignment && assignment.vehicleId && !vehicles.some((v) => v.id === assignment.vehicleId)
               ? [...vehicles, { id: assignment.vehicleId, label: `${assignment.vehicleLabel} (tidak tersedia)` }]
               : vehicles;
     const driverOptions =
          assignment && assignment.driverId && !drivers.some((d) => d.id === assignment.driverId)
               ? [...drivers, { id: assignment.driverId, label: `${assignment.driverName} (nonaktif)` }]
               : drivers;

     function handleOpenChange(next: boolean) {
          setOpen(next);
          if (next) {
               reset(defaults(assignment));
               setServerError(null);
          }
     }

     function onBookingChange(e: ChangeEvent<HTMLSelectElement>) {
          const b = bookings.find((x) => x.id === e.target.value);
          if (b) {
               setValue("startDate", b.startDate, { shouldValidate: true });
               setValue("endDate", b.endDate, { shouldValidate: true });
          }
     }

     function onSubmit(values: AssignmentValues) {
          setServerError(null);
          startTransition(async () => {
               const res = assignment ? await updateAssignment(assignment.id, values) : await createAssignment(values);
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
                    <DialogTitle>{assignment ? "Ubah Penugasan" : "Tambah Penugasan"}</DialogTitle>
                    <DialogDescription>
                         Pilih kendaraan, driver, atau keduanya. Tanggal yang bentrok dengan penugasan lain akan ditolak.
                    </DialogDescription>

                    <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
                         {assignment ? (
                              <div>
                                   <p className="text-sm font-medium">Booking</p>
                                   <p className="text-sm text-muted-foreground">
                                        {assignment.bookingCode} - {assignment.customerName}
                                   </p>
                              </div>
                         ) : (
                              <FormField label="Booking" htmlFor="bookingId" error={errors.bookingId?.message}>
                                   <Select id="bookingId" {...register("bookingId", { onChange: onBookingChange })}>
                                        <option value="">- Pilih booking -</option>
                                        {bookings.map((b) => (
                                             <option key={b.id} value={b.id}>
                                                  {b.label}
                                             </option>
                                        ))}
                                   </Select>
                              </FormField>
                         )}

                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Kendaraan" htmlFor="vehicleId" error={errors.vehicleId?.message}>
                                   <Select id="vehicleId" {...register("vehicleId")}>
                                        <option value="">- Tanpa kendaraan -</option>
                                        {vehicleOptions.map((v) => (
                                             <option key={v.id} value={v.id}>
                                                  {v.label}
                                             </option>
                                        ))}
                                   </Select>
                              </FormField>
                              <FormField label="Driver" htmlFor="driverId" error={errors.driverId?.message}>
                                   <Select id="driverId" {...register("driverId")}>
                                        <option value="">- Tanpa driver -</option>
                                        {driverOptions.map((d) => (
                                             <option key={d.id} value={d.id}>
                                                  {d.label}
                                             </option>
                                        ))}
                                   </Select>
                              </FormField>
                         </div>

                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Tanggal mulai" htmlFor="startDate" error={errors.startDate?.message}>
                                   <Input id="startDate" type="date" {...register("startDate")} />
                              </FormField>
                              <FormField label="Tanggal selesai" htmlFor="endDate" error={errors.endDate?.message}>
                                   <Input id="endDate" type="date" {...register("endDate")} />
                              </FormField>
                         </div>

                         <FormField label="Catatan (opsional)" htmlFor="notes" error={errors.notes?.message}>
                              <Textarea id="notes" rows={2} {...register("notes")} />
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