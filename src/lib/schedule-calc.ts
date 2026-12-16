// Hitungan jadwal dan bentrok. Tanggal berupa teks YYYY-MM-DD (tidak ada risiko geser zona waktu).

export type DateRange = { start: string; end: string };

/** Dua rentang bentrok bila tumpang tindih, termasuk bila hanya bersinggungan di satu hari. */
export function rangesOverlap(a: DateRange, b: DateRange): boolean {
     return a.start <= b.end && b.start <= a.end;
}

export type Candidate = {
     id?: string;
     vehicleId: string | null;
     driverId: string | null;
     start: string;
     end: string;
};

export type ExistingAssignment = {
     id: string;
     vehicleId: string | null;
     driverId: string | null;
     start: string;
     end: string;
     bookingCode: string;
};

export type ConflictKind = "VEHICLE" | "DRIVER";

export type Conflict = {
     kind: ConflictKind;
     assignmentId: string;
     bookingCode: string;
     start: string;
     end: string;
};

/** Cari penugasan lama yang bentrok dengan kandidat. Penugasan dengan id yang sama (saat ubah) diabaikan. */
export function findConflicts(candidate: Candidate, existing: ExistingAssignment[]): Conflict[] {
     const result: Conflict[] = [];
     for (const e of existing) {
          if (candidate.id && e.id === candidate.id) continue;
          if (!rangesOverlap(candidate, e)) continue;
          if (candidate.vehicleId && e.vehicleId === candidate.vehicleId) {
               result.push({ kind: "VEHICLE", assignmentId: e.id, bookingCode: e.bookingCode, start: e.start, end: e.end });
          }
          if (candidate.driverId && e.driverId === candidate.driverId) {
               result.push({ kind: "DRIVER", assignmentId: e.id, bookingCode: e.bookingCode, start: e.start, end: e.end });
          }
     }
     return result;
}

const MONTH_NAMES = [
     "Januari",
     "Februari",
     "Maret",
     "April",
     "Mei",
     "Juni",
     "Juli",
     "Agustus",
     "September",
     "Oktober",
     "November",
     "Desember",
];

/** Bulan berformat YYYY-MM. */
export function isValidMonth(value: string): boolean {
     return /^(19|20)\d{2}-(0[1-9]|1[0-2])$/.test(value);
}

/** Semua tanggal dalam bulan, mis. "2026-12" menjadi 31 tanggal. */
export function monthDays(ym: string): string[] {
     const y = Number(ym.slice(0, 4));
     const m = Number(ym.slice(5, 7));
     const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
     return Array.from({ length: count }, (_, i) => `${ym}-${String(i + 1).padStart(2, "0")}`);
}

export function shiftMonth(ym: string, delta: number): string {
     const y = Number(ym.slice(0, 4));
     const m = Number(ym.slice(5, 7));
     const d = new Date(Date.UTC(y, m - 1 + delta, 1));
     return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** "2026-12" menjadi "Desember 2026". */
export function monthLabel(ym: string): string {
     const m = Number(ym.slice(5, 7));
     return `${MONTH_NAMES[m - 1] ?? ""} ${ym.slice(0, 4)}`;
}

/** "2026-12-05" menjadi "05/12/2026". */
export function dmy(ymd: string): string {
     return `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}/${ymd.slice(0, 4)}`;
}