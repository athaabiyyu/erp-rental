// Satu-satunya tempat format uang dan tanggal. Uang selalu integer Rupiah.

const TIME_ZONE = "Asia/Jakarta";

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(amount: number | bigint): string {
  if (typeof amount === "number" && !Number.isInteger(amount)) {
    throw new Error("Nilai uang harus integer Rupiah.");
  }
  return rupiahFormatter.format(amount);
}

export function formatTanggal(date: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: TIME_ZONE,
  }).format(new Date(date));
}

export function formatTanggalJam(date: Date | string): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  }).format(new Date(date));
}

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Angka polos dengan titik ribuan, tanpa simbol Rp (contoh 850.000). Untuk Excel dan PDF. */
export function formatAngka(amount: number | bigint): string {
  if (typeof amount === "number" && !Number.isInteger(amount)) {
    throw new Error("Nilai uang harus integer Rupiah.");
  }
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(amount);
}

/** Tanggal murni (kolom @db.Date, UTC) menjadi dd/mm/yyyy tanpa bergeser hari. */
export function formatTanggalMurni(date: Date): string {
  return `${pad2(date.getUTCDate())}/${pad2(date.getUTCMonth() + 1)}/${date.getUTCFullYear()}`;
}

/** Periode seperti di invoice: 01-05/10/2026, atau dd/mm/yyyy-dd/mm/yyyy bila beda bulan. */
export function formatPeriode(start: Date | null, end: Date | null): string {
  const a = start ?? end;
  const b = end ?? start;
  if (!a || !b) return "";
  if (formatTanggalMurni(a) === formatTanggalMurni(b)) return formatTanggalMurni(a);
  if (a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear()) {
    return `${pad2(a.getUTCDate())}-${formatTanggalMurni(b)}`;
  }
  return `${formatTanggalMurni(a)}-${formatTanggalMurni(b)}`;
}