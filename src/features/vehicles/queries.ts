import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { buildPageMeta, type ListParams, type StatusFilterValue } from "@/lib/pagination";

// Kendaraan tidak punya kolom isActive: "nonaktif" berarti status NONAKTIF.
function vehicleStatusWhere(status: StatusFilterValue): Prisma.VehicleWhereInput {
     if (status === "aktif") return { status: { not: "NONAKTIF" } };
     if (status === "nonaktif") return { status: "NONAKTIF" };
     return {};
}

export async function listVehicles({ q, status, page }: ListParams) {
     const where: Prisma.VehicleWhereInput = {
          ...vehicleStatusWhere(status),
          ...(q
               ? {
                    OR: [
                         { plate: { contains: q, mode: "insensitive" } },
                         { model: { contains: q, mode: "insensitive" } },
                    ],
               }
               : {}),
     };

     const total = await db.vehicle.count({ where });
     const meta = buildPageMeta(total, page);
     const items = await db.vehicle.findMany({
          where,
          orderBy: { plate: "asc" },
          skip: meta.skip,
          take: meta.take,
     });

     return { items, total, page: meta.page, totalPages: meta.totalPages };
}