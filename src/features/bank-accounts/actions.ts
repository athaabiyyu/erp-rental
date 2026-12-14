"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { emptyToNull } from "@/lib/text";
import { parseRupiahInput } from "@/lib/money";
import type { ActionResult } from "@/lib/action-result";
import { bankAccountSchema, type BankAccountInput } from "@/lib/validations/bank-account";

const PATH = "/master-data/bank-accounts";

export async function saveBankAccount(id: string | null, values: BankAccountInput): Promise<ActionResult> {
     await requireUser();

     const parsed = bankAccountSchema.safeParse(values);
     if (!parsed.success) {
          return { ok: false, error: parsed.error.issues[0]?.message ?? "Data tidak valid." };
     }

     const v = parsed.data;
     const openingBalance = v.openingBalance === "" ? BigInt(0) : parseRupiahInput(v.openingBalance);
     if (openingBalance === null) {
          return { ok: false, error: "Saldo awal tidak valid." };
     }

     const data = {
          name: v.name,
          type: v.type,
          bankName: emptyToNull(v.bankName),
          accountNumber: emptyToNull(v.accountNumber),
          accountHolder: emptyToNull(v.accountHolder),
          openingBalance,
          // Rekening kas tidak pernah tampil di invoice.
          showOnInvoice: v.type === "BANK" && v.showOnInvoice,
     };

     try {
          if (id) {
               await db.bankAccount.update({ where: { id }, data });
          } else {
               await db.bankAccount.create({ data });
          }
     } catch {
          return { ok: false, error: "Gagal menyimpan data. Coba lagi." };
     }

     revalidatePath(PATH);
     return { ok: true };
}

export async function setBankAccountActive(id: string, isActive: boolean): Promise<ActionResult> {
     await requireUser();

     try {
          await db.bankAccount.update({ where: { id }, data: { isActive } });
     } catch {
          return { ok: false, error: "Data tidak ditemukan." };
     }

     revalidatePath(PATH);
     return { ok: true };
}