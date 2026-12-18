export const AGING_BUCKETS = ["BELUM_JATUH_TEMPO", "1_30", "31_60", "61_90", "LEBIH_90", "TANPA_TANGGAL"] as const;
export type AgingBucket = (typeof AGING_BUCKETS)[number];

export const AGING_BUCKET_LABEL: Record<AgingBucket, string> = {
     BELUM_JATUH_TEMPO: "Belum jatuh tempo",
     "1_30": "Terlambat 1–30 hari",
     "31_60": "Terlambat 31–60 hari",
     "61_90": "Terlambat 61–90 hari",
     LEBIH_90: "Terlambat >90 hari",
     TANPA_TANGGAL: "Jatuh tempo belum dicatat",
};

function dayNumber(date: string): number {
     const [year, month, day] = date.split("-").map(Number);
     return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

export function overdueDays(dueDate: string | null, today: string): number | null {
     if (dueDate === null) return null;
     return Math.max(0, dayNumber(today) - dayNumber(dueDate));
}

export function agingBucket(dueDate: string | null, today: string): AgingBucket {
     const days = overdueDays(dueDate, today);
     if (days === null) return "TANPA_TANGGAL";
     if (days === 0) return "BELUM_JATUH_TEMPO";
     if (days <= 30) return "1_30";
     if (days <= 60) return "31_60";
     if (days <= 90) return "61_90";
     return "LEBIH_90";
}

export function reconciliationDifference(statementBalance: bigint, systemBalance: bigint): bigint {
     return statementBalance - systemBalance;
}
