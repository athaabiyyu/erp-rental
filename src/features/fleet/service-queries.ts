import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { buildPageMeta } from "@/lib/pagination";
import { dateToInputValue, todayJakartaInput } from "@/lib/date-input";
import { bigintToInputString } from "@/lib/money";
import { buildReminders } from "@/lib/reminder-calc";
import type { VehicleOption } from "./queries";

/** Baris servis yang aman dikirim ke komponen client (semua teks). */
export type ServiceRow = {
     id: string;
     vehicleId: string;
     vehicleLabel: string;
     serviceDate: string;
     description: string;
     amount: string;
     odometerKm: string;
     vendorId: string;
     vendorName: string;
     nextServiceDate: string;
     notes: string;
};

export type ServiceVendorOption = { id: string; name: string };

export async function listServices({ vehicleId, page }: { vehicleId: string; page: number }) {
     const where: Prisma.ServiceRecordWhereInput = { deletedAt: null, ...(vehicleId ? { vehicleId } : {}) };

     const [total, sum] = await Promise.all([
          db.serviceRecord.count({ where }),
          db.serviceRecord.aggregate({ where, _sum: { amount: true } }),
     ]);
     const meta = buildPageMeta(total, page);
     const rows = await db.serviceRecord.findMany({
          where,
          include: {
               vehicle: { select: { plate: true, model: true } },
               vendor: { select: { name: true } },
          },
          orderBy: [{ serviceDate: "desc" }, { createdAt: "desc" }],
          skip: meta.skip,
          take: meta.take,
     });

     const items: ServiceRow[] = rows.map((s) => ({
          id: s.id,
          vehicleId: s.vehicleId,
          vehicleLabel: `${s.vehicle.plate} - ${s.vehicle.model}`,
          serviceDate: dateToInputValue(s.serviceDate),
          description: s.description,
          amount: bigintToInputString(s.amount),
          odometerKm: s.odometerKm === null ? "" : String(s.odometerKm),
          vendorId: s.vendorId ?? "",
          vendorName: s.vendor?.name ?? "",
          nextServiceDate: dateToInputValue(s.nextServiceDate),
          notes: s.notes ?? "",
     }));

     return {
          items,
          total,
          totalCost: sum._sum.amount ?? BigInt(0),
          page: meta.page,
          totalPages: meta.totalPages,
     };
}

/** Kendaraan (semua status) dan vendor aktif untuk filter dan form servis. */
export async function getServiceFormOptions() {
     const [vehicles, vendors] = await Promise.all([
          db.vehicle.findMany({
               select: { id: true, plate: true, model: true },
               orderBy: { plate: "asc" },
          }),
          db.vendor.findMany({
               where: { isActive: true },
               select: { id: true, name: true },
               orderBy: { name: "asc" },
          }),
     ]);
     return {
          vehicles: vehicles.map<VehicleOption>((v) => ({ id: v.id, label: `${v.plate} - ${v.model}` })),
          vendors: vendors.map<ServiceVendorOption>((v) => ({ id: v.id, name: v.name })),
     };
}

function toText(d: Date | null): string | null {
     return d ? dateToInputValue(d) : null;
}

/** Dokumen kendaraan yang sudah lewat atau jatuh tempo dalam 30 hari. */
export async function getReminders() {
     const vehicles = await db.vehicle.findMany({
          where: {
               status: { not: "NONAKTIF" },
               OR: [
                    { taxDueDate: { not: null } },
                    { stnkDueDate: { not: null } },
                    { kirDueDate: { not: null } },
                    { insuranceDueDate: { not: null } },
               ],
          },
          select: {
               id: true,
               plate: true,
               model: true,
               status: true,
               taxDueDate: true,
               stnkDueDate: true,
               kirDueDate: true,
               insuranceDueDate: true,
          },
     });

     return buildReminders(
          vehicles.map((v) => ({
               id: v.id,
               plate: v.plate,
               model: v.model,
               status: v.status,
               taxDueDate: toText(v.taxDueDate),
               stnkDueDate: toText(v.stnkDueDate),
               kirDueDate: toText(v.kirDueDate),
               insuranceDueDate: toText(v.insuranceDueDate),
          })),
          todayJakartaInput(),
     );
}