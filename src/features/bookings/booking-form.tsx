"use client";

import { useId, useState, useTransition } from "react";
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

export type BookingFormData = BookingInput & { id: string };
export type CustomerOption = { name: string };

function toDefaults(booking?: BookingFormData): BookingInput {
     return {
          customerName: booking?.customerName ?? "",
          serviceType: booking?.serviceType ?? "RENTAL",
          serviceName: booking?.serviceName ?? "",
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
     serviceNames,
     children,
}: {
     booking?: BookingFormData;
     customers: CustomerOption[];
     serviceNames: string[];
     children: React.ReactNode;
}) {
     const [open, setOpen] = useState(false);
     const [serverError, setServerError] = useState<string | null>(null);
     const [isPending, startTransition] = useTransition();
     const customerListId = useId();
     const serviceListId = useId();

     const {
          register,
          handleSubmit,
          reset,
          formState: { errors },
     } = useForm<BookingInput>({
          resolver: zodResolver(bookingSchema),
          defaultValues: toDefaults(booking),
     });

     const customerNames = Array.from(
          new Map(customers.map((customer) => [customer.name.toLowerCase(), customer.name])).values(),
     );
     if (booking && !customerNames.some((name) => name.toLowerCase() === booking.customerName.toLowerCase())) {
          customerNames.unshift(booking.customerName);
     }
     const availableServiceNames = [...serviceNames];
     if (booking && !availableServiceNames.includes(booking.serviceName)) {
          availableServiceNames.unshift(booking.serviceName);
     }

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
                         <FormField label="Customer" htmlFor="customerName" error={errors.customerName?.message}>
                              <Input
                                   id="customerName"
                                   list={customerListId}
                                   autoComplete="off"
                                   placeholder="Cari atau ketik nama customer..."
                                   {...register("customerName")}
                              />
                              <datalist id={customerListId}>
                                   {customerNames.map((name) => (
                                        <option key={name} value={name} />
                                   ))}
                              </datalist>
                              <p className="mt-1 text-xs text-muted-foreground">
                                   Customer baru otomatis ditambahkan ke Master Data.
                              </p>
                         </FormField>

                         <div className="grid gap-4 sm:grid-cols-2">
                              <FormField label="Kategori layanan" htmlFor="serviceType" error={errors.serviceType?.message}>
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

                         <FormField label="Nama layanan" htmlFor="serviceName" error={errors.serviceName?.message}>
                              <Input
                                   id="serviceName"
                                   list={serviceListId}
                                   autoComplete="off"
                                   placeholder="Cari atau ketik nama layanan..."
                                   {...register("serviceName")}
                              />
                              <datalist id={serviceListId}>
                                   {availableServiceNames.map((name) => (
                                        <option key={name} value={name} />
                                   ))}
                              </datalist>
                              <p className="mt-1 text-xs text-muted-foreground">
                                   Nama layanan baru muncul sebagai pilihan untuk booking berikutnya.
                              </p>
                         </FormField>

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