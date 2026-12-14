// Helper uang untuk BigInt (integer Rupiah). Tidak ada Number di jalur ini.
// Tampilan uang tetap lewat formatRupiah di format.ts.

const PLAIN = /^\d+$/;
const GROUPED = /^\d{1,3}(\.\d{3})+$/; // titik hanya sebagai pemisah ribuan

/** Maksimal 15 digit (Rp 999 triliun), jauh di bawah batas BigInt Postgres. */
export const MAX_RUPIAH_DIGITS = 15;

function cleanRupiahInput(input: string): string {
     return input.trim().replace(/\./g, "");
}

/** Valid: "5000000" atau "5.000.000". Tidak valid: kosong, minus, koma, "1.5". */
export function isValidRupiahInput(input: string): boolean {
     const value = input.trim();
     if (!PLAIN.test(value) && !GROUPED.test(value)) return false;
     return cleanRupiahInput(value).length <= MAX_RUPIAH_DIGITS;
}

/** Mengubah input pengguna ke bigint. Mengembalikan null bila tidak valid. */
export function parseRupiahInput(input: string): bigint | null {
     if (!isValidRupiahInput(input)) return null;
     return BigInt(cleanRupiahInput(input));
}

/** bigint -> string angka polos, untuk diisikan ke form. */
export function bigintToInputString(value: bigint): string {
     return value.toString();
}