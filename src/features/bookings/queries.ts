import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { buildPageMeta } from "@/lib/pagination";
import type { BookingListParams } from "./params";

export async function listBookings({ q, status, service, page }: BookingListParams) {
     const where: Prisma.BookingWhereInput = {
          deletedAt: null,
          ...(status !== "semua" ? { status } : {}),
          ...(service !== "semua" ? { serviceType: service } : {}),
          ...(q
               ? {
                    OR: [
                         { code: { contains: q, mode: "insensitive" } },
                         { serviceName: { contains: q, mode: "insensitive" } },
                         { destination: { contains: q, mode: "insensitive" } },
                         { customer: { name: { contains: q, mode: "insensitive" } } },
                    ],
               }
               : {}),
     };

     const total = await db.booking.count({ where });
     const meta = buildPageMeta(total, page);
     const items = await db.booking.findMany({
          where,
          include: { customer: { select: { name: true } } },
          orderBy: [{ startDate: "desc" }, { createdAt: "desc" }],
          skip: meta.skip,
          take: meta.take,
     });

     return { items, total, page: meta.page, totalPages: meta.totalPages };
}

export type BookingRow = Awaited<ReturnType<typeof listBookings>>["items"][number];

/** Customer aktif untuk dropdown di form booking. */
export async function listCustomerOptions() {
     return db.customer.findMany({
          where: { isActive: true },
          select: { id: true, name: true },
          orderBy: { name: "asc" },
     });
}

/** Nama layanan yang pernah dipakai, termasuk dari booking terhapus, agar bisa dipilih ulang. */
export async function listServiceOptions() {
     const services = await db.booking.findMany({
          where: { serviceName: { not: "" } },
          select: { serviceName: true },
          distinct: ["serviceName"],
          orderBy: { serviceName: "asc" },
     });
     return services.map(({ serviceName }) => serviceName);
}