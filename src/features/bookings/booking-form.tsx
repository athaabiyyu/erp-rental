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
     STANDARD_SERVICE_TYPES,
     SERVICE_TYPE_LABEL,
     bookingSchema,
     type BookingInput,
     type ServiceTypeValue,
} from "@/lib/validations/booking";
import { saveBooking } from "./actions";

export type BookingFormData = BookingInput & { id: string; customerId: string };
export type CustomerOption = { id: string; name: string };
export type ServiceOption = { name: string; serviceType: ServiceTypeValue };

const ADD_CUSTOMER_OPTION = "__add_customer__";
const ADD_SERVICE_OPTION = "__add_service__";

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
     serviceOptions,
     children,
}: {
     booking?: BookingFormData;
     customers: CustomerOption[];
     serviceOptions: ServiceOption[];
     children: React.ReactNode;
}) {
     const [open, setOpen] = useState(false);
     const [serverError, setServerError] = useState<string | null>(null);
     const [isPending, startTransition] = useTransition();
     const [customerSelection, setCustomerSelection] = useState("");
     const [serviceSelection, setServiceSelection] = useState("");

     const {
          register,
          handleSubmit,
          reset,
          clearErrors,
          setValue,
          formState: { errors },
     } = useForm<BookingInput>({
          resolver: zodResolver(bookingSchema),
          defaultValues: toDefaults(booking),
     });

     const customerOptions = [...customers];
     if (booking && !customerOptions.some((customer) => customer.id === booking.customerId)) {
          customerOptions.unshift({ id: booking.customerId, name: booking.customerName });
     }
     const availableServiceOptions = [...serviceOptions];
     if (
          booking &&
          !availableServiceOptions.some(
               (service) => service.name === booking.serviceName && service.serviceType === booking.serviceType,
          )
     ) {
          availableServiceOptions.unshift({ name: booking.serviceName, serviceType: booking.serviceType });
     }
     const selectableServices = [
          ...STANDARD_SERVICE_TYPES.map((serviceType) => ({
               value: `category:${serviceType}`,
               label: SERVICE_TYPE_LABEL[serviceType],
               serviceType,
               serviceName: SERVICE_TYPE_LABEL[serviceType],
          })),
          ...availableServiceOptions.map((service, index) => ({
               value: `custom:${index}`,
               label: STANDARD_SERVICE_TYPES.some(
                    (serviceType) => SERVICE_TYPE_LABEL[serviceType].toLowerCase() === service.name.toLowerCase(),
               )
                    ? `${service.name} (Layanan lain)`
                    : service.name,
               serviceType: service.serviceType,
               serviceName: service.name,
          })),
     ];

     const handleOpenChange = (next: boolean) => {
          if (next) {
               reset(toDefaults(booking));
               setServerError(null);
               setCustomerSelection(booking?.customerId ?? "");
               const standardService = booking
                    ? STANDARD_SERVICE_TYPES.find(
                           (serviceType) =>
                                booking.serviceType === serviceType &&
                                booking.serviceName === SERVICE_TYPE_LABEL[serviceType],
                      )
                    : undefined;
               const serviceIndex = booking
                    ? availableServiceOptions.findIndex(
                           (service) =>
                                service.name === booking.serviceName && service.serviceType === booking.serviceType,
                      )
                    : -1;
               setServiceSelection(
                    standardService
                         ? `category:${standardService}`
                         : serviceIndex >= 0
                           ? `custom:${serviceIndex}`
                           : booking
                             ? ADD_SERVICE_OPTION
                             : "",
               );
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
                         <FormField
                              label="Customer"
                              htmlFor={customerSelection === ADD_CUSTOMER_OPTION ? "customerName" : "customerSelection"}
                              error={errors.customerName?.message}
                         >
                              {customerSelection === ADD_CUSTOMER_OPTION ? (
                                   <div className="space-y-2">
                                        <Input
                                             id="customerName"
                                             autoFocus
                                             placeholder="Nama customer baru..."
                                             {...register("customerName")}
                                        />
                                        <Button
                                             type="button"
                                             variant="ghost"
                                             className="h-auto p-0 text-xs"
                                             onClick={() => {
                                                  setCustomerSelection("");
                                                  setValue("customerName", "", { shouldDirty: true });
                                                  clearErrors("customerName");
                                             }}
                                        >
                                             Pilih customer yang sudah ada
                                        </Button>
                                   </div>
                              ) : (
                                   <>
                                        <Select
                                             id="customerSelection"
                                             value={customerSelection}
                                             onChange={(event) => {
                                                  const selected = event.target.value;
                                                  setCustomerSelection(selected);
                                                  const customer = customerOptions.find((option) => option.id === selected);
                                                  setValue("customerName", customer?.name ?? "", { shouldDirty: true });
                                                  clearErrors("customerName");
                                             }}
                                        >
                                             <option value="">Pilih customer...</option>
                                             {customerOptions.map((customer) => (
                                                  <option key={customer.id} value={customer.id}>
                                                       {customer.name}
                                                  </option>
                                             ))}
                                             <option value={ADD_CUSTOMER_OPTION}>+ Tambah customer baru</option>
                                        </Select>
                                        <input type="hidden" {...register("customerName")} />
                                   </>
                              )}
                              {customerSelection === ADD_CUSTOMER_OPTION && (
                                   <p className="mt-1 text-xs text-muted-foreground">
                                        Customer baru otomatis ditambahkan ke Master Data.
                                   </p>
                              )}
                         </FormField>

                         <FormField
                              label="Layanan"
                              htmlFor={serviceSelection === ADD_SERVICE_OPTION ? "serviceName" : "serviceSelection"}
                              error={errors.serviceName?.message ?? errors.serviceType?.message}
                         >
                              {serviceSelection === ADD_SERVICE_OPTION ? (
                                   <div className="space-y-2">
                                        <Input
                                             id="serviceName"
                                             autoFocus
                                             placeholder="Nama layanan lain..."
                                             {...register("serviceName")}
                                        />
                                        <input type="hidden" {...register("serviceType")} />
                                        <Button
                                             type="button"
                                             variant="ghost"
                                             className="h-auto p-0 text-xs"
                                             onClick={() => {
                                                  setServiceSelection("");
                                                  setValue("serviceType", "RENTAL", { shouldDirty: true });
                                                  setValue("serviceName", "", { shouldDirty: true });
                                                  clearErrors("serviceType");
                                                  clearErrors("serviceName");
                                             }}
                                        >
                                             Pilih layanan dari daftar
                                        </Button>
                                   </div>
                              ) : (
                                   <>
                                        <Select
                                             id="serviceSelection"
                                             value={serviceSelection}
                                             onChange={(event) => {
                                                  const selected = event.target.value;
                                                  setServiceSelection(selected);
                                                  const service = selectableServices.find(
                                                       (option) => option.value === selected,
                                                  );
                                                  const isOther = selected === ADD_SERVICE_OPTION;
                                                  setValue("serviceType", isOther ? "OTHER" : service?.serviceType ?? "RENTAL", {
                                                       shouldDirty: true,
                                                  });
                                                  setValue("serviceName", isOther ? "" : service?.serviceName ?? "", {
                                                       shouldDirty: true,
                                                  });
                                                  clearErrors("serviceType");
                                                  clearErrors("serviceName");
                                             }}
                                        >
                                             <option value="">Pilih layanan...</option>
                                             {selectableServices.map((service) => (
                                                  <option key={service.value} value={service.value}>
                                                       {service.label}
                                                  </option>
                                             ))}
                                             <option value={ADD_SERVICE_OPTION}>Layanan lain / Tambah layanan baru</option>
                                        </Select>
                                        <input type="hidden" {...register("serviceType")} />
                                        <input type="hidden" {...register("serviceName")} />
                                   </>
                              )}
                              {serviceSelection === ADD_SERVICE_OPTION && (
                                   <p className="mt-1 text-xs text-muted-foreground">
                                        Layanan baru akan tersedia di daftar untuk booking berikutnya.
                                   </p>
                              )}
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