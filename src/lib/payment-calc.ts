export const PAYMENT_STATUSES = ["BELUM_BAYAR", "SEBAGIAN", "LUNAS", "JATUH_TEMPO"] as const;
export type PaymentStatusValue = (typeof PAYMENT_STATUSES)[number];

export const PAYMENT_STATUS_LABEL: Record<PaymentStatusValue, string> = {
     BELUM_BAYAR: "Belum bayar",
     SEBAGIAN: "Sebagian",
     LUNAS: "Lunas",
     JATUH_TEMPO: "Jatuh tempo",
};

/** Pembayaran dianggap aktif bila voidedAt kosong atau tidak diberikan. */
export type PaymentAmount = { amount: bigint; voidedAt?: Date | null };

export function totalPaid(payments: PaymentAmount[]): bigint {
     let sum = BigInt(0);
     for (const p of payments) {
          if (!p.voidedAt) sum += p.amount;
     }
     return sum;
}

export function remainingAmount(total: bigint, paid: bigint): bigint {
     const diff = total - paid;
     return diff > BigInt(0) ? diff : BigInt(0);
}

export function isOverpayment(amount: bigint, remaining: bigint): boolean {
     return amount > remaining;
}

/**
 * Status bayar dihitung saat tampil. dueDate dan today berformat YYYY-MM-DD (zona Asia/Jakarta),
 * jadi bisa dibandingkan sebagai teks. Lunas diutamakan, lalu jatuh tempo, lalu sebagian.
 */
export function paymentStatus(input: {
     total: bigint;
     paid: bigint;
     dueDate: string;
     today: string;
}): PaymentStatusValue {
     if (input.paid >= input.total) return "LUNAS";
     if (input.dueDate < input.today) return "JATUH_TEMPO";
     if (input.paid > BigInt(0)) return "SEBAGIAN";
     return "BELUM_BAYAR";
}