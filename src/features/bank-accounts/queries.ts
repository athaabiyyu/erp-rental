import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { buildPageMeta, statusToWhere, type ListParams } from "@/lib/pagination";

export async function listBankAccounts({ q, status, page }: ListParams) {
     const where: Prisma.BankAccountWhereInput = {
          ...statusToWhere(status),
          ...(q
               ? {
                    OR: [
                         { name: { contains: q, mode: "insensitive" } },
                         { bankName: { contains: q, mode: "insensitive" } },
                         { accountNumber: { contains: q, mode: "insensitive" } },
                         { accountHolder: { contains: q, mode: "insensitive" } },
                    ],
               }
               : {}),
     };

     const total = await db.bankAccount.count({ where });
     const meta = buildPageMeta(total, page);
     const items = await db.bankAccount.findMany({
          where,
          orderBy: { name: "asc" },
          skip: meta.skip,
          take: meta.take,
     });

     return { items, total, page: meta.page, totalPages: meta.totalPages };
}