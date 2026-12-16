// Hitungan biaya, HPP, dan margin. Semua uang BigInt, tanpa float.

export type RevenueTotals = { total: bigint; taxAmount: bigint };

/**
 * DEFINISI PENDAPATAN UNTUK MARGIN (satu-satunya tempat).
 * Pendapatan = total invoice dikurangi PPN, jadi tanpa PPN:
 * - tanpa PPN: total
 * - DITAMBAH: total - pajak = setelah diskon
 * - TERMASUK: total - pajak = dasar pajak
 * Status: usulan, belum dikonfirmasi pemilik/akuntan.
 */
export function revenueFromTotals(t: RevenueTotals): bigint {
  return t.total - t.taxAmount;
}

export function sumAmounts(items: { amount: bigint }[]): bigint {
  return items.reduce((sum, i) => sum + i.amount, BigInt(0));
}

export function grossProfit(revenue: bigint, cost: bigint): bigint {
  return revenue - cost;
}

/** Margin dalam basis poin (2500 = 25,00%). null bila pendapatan <= 0. Pembulatan setengah ke atas (menjauhi nol). */
export function marginBp(profit: bigint, revenue: bigint): number | null {
  if (revenue <= BigInt(0)) return null;
  const negative = profit < BigInt(0);
  const abs = negative ? -profit : profit;
  const num = abs * BigInt(10000);
  const q = num / revenue;
  const r = num % revenue;
  const rounded = r * BigInt(2) >= revenue ? q + BigInt(1) : q;
  return Number(negative ? -rounded : rounded);
}

/** 2500 menjadi "25,00%", null menjadi "-". */
export function formatMarginBp(bp: number | null): string {
  if (bp === null) return "-";
  const sign = bp < 0 ? "-" : "";
  const abs = Math.abs(bp);
  return `${sign}${Math.floor(abs / 100)},${String(abs % 100).padStart(2, "0")}%`;
}