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
     BOOKING_STATUSES,
     BOOKING_STATUS_LABEL,
     SERVICE_TYPES,
     SERVICE_TYPE_LABEL,
     bookingSchema,
     type BookingInput,
} from "@/lib/validations/booking";
import { saveBooking } from "./actions";

export type BookingFormData = BookingInput & { id: string; customerName: string };
export type CustomerOption = { id: string; name: string };

function toDefaults(booking?: BookingFormData): BookingInput {
     return {
          customerId: booking?.customerId ?? "",
          serviceType: booking?.serviceType ?? "RENTAL",
          startDate: booking?.startDate ?? "",
          endDate: booking?.endDate ?? "",
          destination: booking?.destination ?? "",
          status: booking?.status ?? "BARU",
          notes: booking?.notes ?? "",
     };
}

/** `children` adalah tombol pemicu (Tambah atau Ubah). */
export function BookingFormDialog({
     booking,
     customers,
     children,
}: {
     booking?: BookingFormData;
     customers: CustomerOption[];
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
     } = useForm<BookingInput>({
          resolver: zodResolver(bookingSchema),
          defaultValues: toDefaults(booking),
     });

     // Customer yang sudah nonaktif tetap muncul saat mengubah booking lamanya.
     const options =
          booking && !customers.some((c) => c.id === booking.customerId)
               ? [{ id: booking.customerId, name: `${booking.customerName} (nonaktif)` }, ...customers]
               : customers;

     const handleOpenChange = (next: boolean) => {
          if (next) {
               reset(toDefaults(booking));
               setServerError(null);
          }
          setOpen(next);
     };

     const onSubmit = (values: BookingInput) => {
          setServerError(null);
          startTransition(async () => {
               const result = await saveBooking(booking?.id ?? null, values);
               if (result.ok) setOpen(false);
               else setServerError(result.error);
          });
     };

     return (
          <Dialog open={open} onOpenChange={handleOpenChange}>
               <DialogTrigger asChild>{children}</DialogTrigger>
               <DialogContent className="max-h-[90vh] overflow-y-auto">
                    <DialogTitle>{booking ? "Ubah Booking" : "Tambah Booking"}</DialogTitle>
                    <DialogDescription className="mt-1">
                         Kode booking dibuat otomatis saat disimpan.
                    </DialogDescription>

                    <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
                         <FormField label="Customer" htmlFor="customerId" error={errors.customerId?.message}>
                              <Select id="customerId" {...register("customerId")}>
                                   <option value="">Pilih customer...</option>
                                   {options.map((c) => (
                                        <option key={c.id} value={c.id}>
                                             {c.name}
                                        </option>
                                   ))}
                              </Select>
                         </FormField>

                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Layanan" htmlFor="serviceType" error={errors.serviceType?.message}>
                                   <Select id="serviceType" {...register("serviceType")}>
                                        {SERVICE_TYPES.map((s) => (
                                             <option key={s} value={s}>
                                                  {SERVICE_TYPE_LABEL[s]}
                                             </option>
                                        ))}
                                   </Select>
                              </FormField>
                              <FormField label="Status" htmlFor="status" error={errors.status?.message}>
                                   <Select id="status" {...register("status")}>
                                        {BOOKING_STATUSES.map((s) => (
                                             <option key={s} value={s}>
                                                  {BOOKING_STATUS_LABEL[s]}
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

                         <FormField label="Tujuan / rute" htmlFor="destination" error={errors.destination?.message}>
                              <Input id="destination" placeholder="mis. Bandara Malang - Surabaya" {...register("destination")} />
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