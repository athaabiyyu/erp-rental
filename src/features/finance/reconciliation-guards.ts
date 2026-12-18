import type { Prisma, ReconciliationSourceType } from "@prisma/client";

export async function assertNotReconciled(
     tx: Prisma.TransactionClient,
     sourceType: ReconciliationSourceType,
     sourceIds: string[],
) {
     if (sourceIds.length === 0) return;
     const match = await tx.bankReconciliationMatch.findFirst({
          where: { sourceType, sourceId: { in: sourceIds }, unmatchedAt: null },
          select: { id: true },
     });
     if (match) {
          throw new Error("Transaksi sudah direkonsiliasi. Lepaskan kecocokannya sebelum mengubah atau menghapus.");
     }
}
