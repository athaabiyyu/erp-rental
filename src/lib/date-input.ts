// Konversi tanggal murni (kolom @db.Date) <-> nilai <input type="date"> ("YYYY-MM-DD").
// Selalu pakai UTC supaya tanggal tidak bergeser karena zona waktu.

const DATE_INPUT = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateInput(value: string): boolean {
  if (!DATE_INPUT.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** String kosong = tidak diisi (null). */
export function parseDateInput(value: string): Date | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : new Date(`${trimmed}T00:00:00.000Z`);
}

export function dateToInputValue(date: Date | null): string {
  return date ? date.toISOString().slice(0, 10) : "";
}


/** Tanggal hari ini di zona Asia/Jakarta, format YYYY-MM-DD. */
export function todayJakartaInput(): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
}

/** Tambah (atau kurangi) hari pada string YYYY-MM-DD. */
export function addDaysToInput(value: string, days: number): string {
  const d = new Date(`${value}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}