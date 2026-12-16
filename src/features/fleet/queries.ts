import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { buildPageMeta } from "@/lib/pagination";
import { dateToInputValue, parseDateInput } from "@/lib/date-input";
import { monthDays } from "@/lib/schedule-calc";

/** Penugasan aktif: belum dihapus, dan booking-nya tidak dihapus atau dibatalkan. */
export function activeAssignmentWhere(): Prisma.VehicleAssignmentWhereInput {
     return { deletedAt: null, booking: { deletedAt: null, status: { not: "DIBATALKAN" } } };
}

/** Baris penugasan yang aman dikirim ke komponen client (semua teks). */
export type AssignmentRow = {
     id: string;
     bookingId: string;
     bookingCode: string;
     customerName: string;
     vehicleId: string;
     vehicleLabel: string;
     driverId: string;
     driverName: string;
     startDate: string;
     endDate: string;
     notes: string;
};

export type BookingOption = { id: string; label: string; startDate: string; endDate: string };
export type VehicleOption = { id: string; label: string };
export type DriverOption = { id: string; label: string };

export async function listAssignments(page: number) {
     const where = activeAssignmentWhere();
     const total = await db.vehicleAssignment.count({ where });
     const meta = buildPageMeta(total, page);
     const rows = await db.vehicleAssignment.findMany({
          where,
          include: {
               booking: { select: { code: true, customer: { select: { name: true } } } },
               vehicle: { select: { plate: true, model: true } },
               driver: { select: { name: true } },
          },
          orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
          skip: meta.skip,
          take: meta.take,
     });

     const items: AssignmentRow[] = rows.map((a) => ({
          id: a.id,
          bookingId: a.bookingId,
          bookingCode: a.booking.code,
          customerName: a.booking.customer.name,
          vehicleId: a.vehicleId ?? "",
          vehicleLabel: a.vehicle ? `${a.vehicle.plate} - ${a.vehicle.model}` : "",
          driverId: a.driverId ?? "",
          driverName: a.driver?.name ?? "",
          startDate: dateToInputValue(a.startDate),
          endDate: dateToInputValue(a.endDate),
          notes: a.notes ?? "",
     }));

     return { items, total, page: meta.page, totalPages: meta.totalPages };
}

export type ScheduleBlock = { id: string; bookingCode: string; start: string; end: string };
export type ScheduleResource = { id: string; label: string; sub: string; blocks: ScheduleBlock[] };

export async function getSchedule(view: "kendaraan" | "driver", month: string) {
     const days = monthDays(month);
     const firstDay = days[0];
     const lastDay = days[days.length - 1];
     const firstDate = firstDay ? parseDateInput(firstDay) : null;
     const lastDate = lastDay ? parseDateInput(lastDay) : null;
     if (!firstDate || !lastDate) return { days, resources: [] as ScheduleResource[] };

     const base =
          view === "kendaraan"
               ? (
                    await db.vehicle.findMany({
                         where: { status: { not: "NONAKTIF" } },
                         select: { id: true, plate: true, model: true },
                         orderBy: { plate: "asc" },
                    })
               ).map((v) => ({ id: v.id, label: v.plate, sub: v.model }))
               : (
                    await db.driver.findMany({
                         where: { isActive: true },
                         select: { id: true, name: true },
                         orderBy: { name: "asc" },
                    })
               ).map((d) => ({ id: d.id, label: d.name, sub: "" }));

     const assignments = await db.vehicleAssignment.findMany({
          where: {
               ...activeAssignmentWhere(),
               startDate: { lte: lastDate },
               endDate: { gte: firstDate },
               ...(view === "kendaraan" ? { vehicleId: { not: null } } : { driverId: { not: null } }),
          },
          select: {
               id: true,
               vehicleId: true,
               driverId: true,
               startDate: true,
               endDate: true,
               booking: { select: { code: true } },
          },
          orderBy: { startDate: "asc" },
     });

     const byResource = new Map<string, ScheduleBlock[]>();
     for (const a of assignments) {
          const key = view === "kendaraan" ? a.vehicleId : a.driverId;
          if (!key) continue;
          const list = byResource.get(key) ?? [];
          list.push({
               id: a.id,
               bookingCode: a.booking.code,
               start: dateToInputValue(a.startDate),
               end: dateToInputValue(a.endDate),
          });
          byResource.set(key, list);
     }

     const resources: ScheduleResource[] = base.map((r) => ({ ...r, blocks: byResource.get(r.id) ?? [] }));
     return { days, resources };
}

/** Pilihan untuk form penugasan. */
export async function getAssignmentFormOptions() {
     const [bookings, vehicles, drivers] = await Promise.all([
          db.booking.findMany({
               where: { deletedAt: null, status: { not: "DIBATALKAN" } },
               select: {
                    id: true,
                    code: true,
                    startDate: true,
                    endDate: true,
                    customer: { select: { name: true } },
               },
               orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
               take: 300,
          }),
          db.vehicle.findMany({
               where: { status: { notIn: ["SERVIS", "NONAKTIF"] } },
               select: { id: true, plate: true, model: true },
               orderBy: { plate: "asc" },
          }),
          db.driver.findMany({
               where: { isActive: true },
               select: { id: true, name: true },
               orderBy: { name: "asc" },
          }),
     ]);

     return {
          bookings: bookings.map<BookingOption>((b) => ({
               id: b.id,
               label: `${b.code} - ${b.customer.name}`,
               startDate: dateToInputValue(b.startDate),
               endDate: dateToInputValue(b.endDate),
          })),
          vehicles: vehicles.map<VehicleOption>((v) => ({ id: v.id, label: `${v.plate} - ${v.model}` })),
          drivers: drivers.map<DriverOption>((d) => ({ id: d.id, label: d.name })),
     };
}