import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { buildPageMeta, statusToWhere, type ListParams } from "@/lib/pagination";

export async function listCustomers({ q, status, page }: ListParams) {
     const where: Prisma.CustomerWhereInput = {
          ...statusToWhere(status),
          ...(q
               ? {
                    OR: [
                         { name: { contains: q, mode: "insensitive" } },
                         { contactPerson: { contains: q, mode: "insensitive" } },
                         { phone: { contains: q, mode: "insensitive" } },
                    ],
               }
               : {}),
     };

     const total = await db.customer.count({ where });
     const meta = buildPageMeta(total, page);
     const items = await db.customer.findMany({
          where,
          orderBy: { name: "asc" },
          skip: meta.skip,
          take: meta.take,
     });

     return { items, total, page: meta.page, totalPages: meta.totalPages };
}