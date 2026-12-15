import { db } from "@/lib/db";
import { dateToInputValue, todayJakartaInput } from "@/lib/date-input";
import { totalsOfInvoice } from "@/lib/invoice-calc";
import { paymentStatus, remainingAmount, totalPaid } from "@/lib/payment-calc";
import type { BankOption } from "./types";

export async function getPaymentBankOptions(): Promise<BankOption[]> {
     const accounts = await db.bankAccount.findMany({
          where: { isActive: true },
          orderBy: [{ type: "asc" }, { name: "asc" }],
          select: { id: true, name: true, type: true },
     });
     return accounts.map((a) => ({
          id: a.id,
          label: `${a.name} (${a.type === "KAS" ? "Kas" : "Bank"})`,
     }));
}

export type ReceivableSummary = {
     outstanding: bigint;
     overdue: bigint;
     unpaidCount: number;
};

/** Ringkasan piutang sederhana: semua invoice TERBIT yang belum lunas. */
export async function getReceivableSummary(): Promise<ReceivableSummary> {
     const today = todayJakartaInput();
     const invoices = await db.invoice.findMany({
          where: { deletedAt: null, status: "TERBIT" },
          select: {
               dueDate: true,
               discount: true,
               taxEnabled: true,
               taxRateBp: true,
               taxMode: true,
               groups: { select: { items: { select: { qty: true, unitPrice: true } } } },
               payments: { where: { voidedAt: null }, select: { amount: true } },
          },
     });

     let outstanding = BigInt(0);
     let overdue = BigInt(0);
     let unpaidCount = 0;

     for (const inv of invoices) {
          const total = totalsOfInvoice(inv).total;
          const paid = totalPaid(inv.payments);
          const remaining = remainingAmount(total, paid);
          if (remaining === BigInt(0)) continue;
          unpaidCount += 1;
          outstanding += remaining;
          const status = paymentStatus({ total, paid, dueDate: dateToInputValue(inv.dueDate), today });
          if (status === "JATUH_TEMPO") overdue += remaining;
     }

     return { outstanding, overdue, unpaidCount };
}