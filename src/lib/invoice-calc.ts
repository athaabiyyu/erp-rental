// Fungsi murni hitung invoice (BigInt Rupiah). Tidak ada tarif bawaan:
// tarif dan mode PPN selalu datang dari input per invoice.
import { quotationSubtotal, type CalcGroup } from "./quotation-calc";

export type TaxModeValue = "DITAMBAH" | "TERMASUK";
export type TaxInput = { rateBp: number; mode: TaxModeValue };

export type InvoiceTotals = {
     subtotal: bigint;
     discount: bigint;
     afterDiscount: bigint;
     taxAmount: bigint;
     total: bigint;
};

/** Bagi n/d dengan pembulatan setengah ke atas (n >= 0, d > 0). */
export function roundDiv(n: bigint, d: bigint): bigint {
     return (n * BigInt(2) + d) / (d * BigInt(2));
}

/** "11" -> 1100, "11,5" -> 1150, "12.25" -> 1225. Tidak valid -> null. Rentang 0,01% sampai 100%. */
export function parseRateToBp(input: string): number | null {
     const s = input.trim();
     if (!/^\d{1,3}([.,]\d{1,2})?$/.test(s)) return null;
     const [intPart, frac = ""] = s.replace(",", ".").split(".");
     const bp = Number(intPart) * 100 + Number(frac.padEnd(2, "0"));
     return bp >= 1 && bp <= 10000 ? bp : null;
}

export function calcInvoiceTotals(
     subtotal: bigint,
     discount: bigint,
     tax: TaxInput | null,
): InvoiceTotals {
     const afterDiscount = subtotal - discount;
     if (!tax) {
          return { subtotal, discount, afterDiscount, taxAmount: BigInt(0), total: afterDiscount };
     }

     const full = BigInt(10000);
     const rate = BigInt(tax.rateBp);

     if (tax.mode === "DITAMBAH") {
          const taxAmount = roundDiv(afterDiscount * rate, full);
          return { subtotal, discount, afterDiscount, taxAmount, total: afterDiscount + taxAmount };
     }

     // TERMASUK: harga sudah mengandung pajak, jadi pajak dipisahkan dari total.
     const base = roundDiv(afterDiscount * full, full + rate);
     return { subtotal, discount, afterDiscount, taxAmount: afterDiscount - base, total: afterDiscount };
}

export type InvoiceLike = {
     discount: bigint;
     taxEnabled: boolean;
     taxRateBp: number | null;
     taxMode: TaxModeValue | null;
     groups: CalcGroup[];
};

export function totalsOfInvoice(inv: InvoiceLike): InvoiceTotals {
     const tax: TaxInput | null =
          inv.taxEnabled && inv.taxRateBp !== null && inv.taxMode !== null
               ? { rateBp: inv.taxRateBp, mode: inv.taxMode }
               : null;
     return calcInvoiceTotals(quotationSubtotal(inv.groups), inv.discount, tax);
}