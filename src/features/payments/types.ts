export type BankOption = { id: string; label: string };

/** Baris pembayaran yang aman dikirim ke komponen client (semua sudah berupa teks). */
export type PaymentRow = {
     id: string;
     dateLabel: string;
     amountLabel: string;
     typeLabel: string;
     methodLabel: string;
     bankName: string;
     notes: string | null;
     isVoided: boolean;
     voidReason: string | null;
};