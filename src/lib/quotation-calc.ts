// Fungsi murni untuk hitung quotation. Semua uang memakai BigInt (Rupiah).
// Memakai BigInt(...) dan bukan literal 0n supaya aman dengan target TypeScript.

export type CalcItem = { qty: number; unitPrice: bigint };
export type CalcGroup = { items: CalcItem[] };

/** Batas total: 15 digit, sama dengan MAX_RUPIAH_DIGITS. */
export const MAX_QUOTATION_TOTAL = BigInt("999999999999999");

export function itemAmount(item: CalcItem): bigint {
     return BigInt(item.qty) * item.unitPrice;
}

export function itemsSubtotal(items: CalcItem[]): bigint {
     return items.reduce((sum, item) => sum + itemAmount(item), BigInt(0));
}

export function quotationSubtotal(groups: CalcGroup[]): bigint {
     return groups.reduce((sum, group) => sum + itemsSubtotal(group.items), BigInt(0));
}

export function isDiscountValid(subtotal: bigint, discount: bigint): boolean {
     return discount >= BigInt(0) && discount <= subtotal;
}

export function quotationTotal(subtotal: bigint, discount: bigint): bigint {
     return subtotal - discount;
}