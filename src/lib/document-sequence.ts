import type { Prisma } from "@prisma/client";
import { formatDocumentNumber, jakartaYear, type DocumentKey } from "@/lib/document-number";

/**
 * Mengambil nomor dokumen berikutnya. WAJIB dipanggil di dalam db.$transaction
 * bersama penyimpanan dokumennya, dengan `tx` sebagai klien.
 *
 * Satu upsert dengan increment bersifat atomik di Postgres, dan baris terkunci
 * sampai transaksi selesai, jadi dua penyimpanan bersamaan tidak mungkin
 * mendapat nomor yang sama. Jika transaksi gagal, nomornya ikut batal (tidak bolong).
 */
export async function nextDocumentNumber(
     tx: Prisma.TransactionClient,
     key: DocumentKey,
     date: Date = new Date(),
): Promise<string> {
     const year = jakartaYear(date);
     // Keep this delegate locally typed in case the generated transaction type
     // has not yet picked up the DocumentSequence model.
     const sequenceTx = tx as Prisma.TransactionClient & {
          documentSequence: {
               upsert(args: {
                    where: { key_year: { key: DocumentKey; year: number } };
                    create: { key: DocumentKey; year: number; lastNumber: number };
                    update: { lastNumber: { increment: number } };
               }): Promise<{ lastNumber: number }>;
          };
     };
     const row = await sequenceTx.documentSequence.upsert({
          where: { key_year: { key, year } },
          create: { key, year, lastNumber: 1 },
          update: { lastNumber: { increment: 1 } },
     });
     return formatDocumentNumber(key, year, row.lastNumber);
}