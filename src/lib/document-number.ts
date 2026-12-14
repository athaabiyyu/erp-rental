// Satu-satunya tempat format nomor dokumen. Ubah format di sini saja.
// Contoh hasil: INV-2026-0001

export type DocumentKey = "INV" | "QUO" | "BKG";

const TIME_ZONE = "Asia/Jakarta";

/** Tahun menurut zona waktu Asia/Jakarta (bukan UTC), supaya pergantian tahun tepat. */
export function jakartaYear(date: Date = new Date()): number {
     const year = new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone: TIME_ZONE }).format(date);
     return Number.parseInt(year, 10);
}

export function formatDocumentNumber(key: DocumentKey, year: number, sequence: number): string {
     return `${key}-${year}-${String(sequence).padStart(4, "0")}`;
}