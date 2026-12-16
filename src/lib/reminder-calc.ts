// Hitungan pengingat dokumen kendaraan. Tanggal berupa teks YYYY-MM-DD (tidak ada risiko geser zona waktu).

export const REMINDER_WINDOW_DAYS = 30;

export type DocKind = "PAJAK" | "STNK" | "KIR" | "ASURANSI";

export const DOC_LABEL: Record<DocKind, string> = {
     PAJAK: "Pajak kendaraan",
     STNK: "STNK",
     KIR: "KIR",
     ASURANSI: "Asuransi",
};

function toUtc(ymd: string): number {
     return Date.UTC(Number(ymd.slice(0, 4)), Number(ymd.slice(5, 7)) - 1, Number(ymd.slice(8, 10)));
}

/** Selisih hari dari `from` ke `to` (negatif bila `to` lebih awal). */
export function daysBetween(from: string, to: string): number {
     return Math.round((toUtc(to) - toUtc(from)) / 86400000);
}

export type ReminderLevel = "LEWAT" | "SEGERA" | "AMAN";

export function reminderLevel(daysLeft: number, windowDays: number = REMINDER_WINDOW_DAYS): ReminderLevel {
     if (daysLeft < 0) return "LEWAT";
     if (daysLeft <= windowDays) return "SEGERA";
     return "AMAN";
}

export function describeDays(daysLeft: number): string {
     if (daysLeft < 0) return `Lewat ${Math.abs(daysLeft)} hari`;
     if (daysLeft === 0) return "Hari ini";
     if (daysLeft === 1) return "Besok";
     return `${daysLeft} hari lagi`;
}

export type VehicleDocDates = {
     id: string;
     plate: string;
     model: string;
     status: string;
     taxDueDate: string | null;
     stnkDueDate: string | null;
     kirDueDate: string | null;
     insuranceDueDate: string | null;
};

export type Reminder = {
     vehicleId: string;
     plate: string;
     model: string;
     kind: DocKind;
     dueDate: string;
     daysLeft: number;
     level: "LEWAT" | "SEGERA";
};

/** Pengingat yang sudah lewat atau jatuh tempo dalam `windowDays` hari. Kendaraan NONAKTIF dan tanggal kosong dilewati. */
export function buildReminders(
     vehicles: VehicleDocDates[],
     today: string,
     windowDays: number = REMINDER_WINDOW_DAYS,
): Reminder[] {
     const result: Reminder[] = [];
     for (const v of vehicles) {
          if (v.status === "NONAKTIF") continue;
          const docs: [DocKind, string | null][] = [
               ["PAJAK", v.taxDueDate],
               ["STNK", v.stnkDueDate],
               ["KIR", v.kirDueDate],
               ["ASURANSI", v.insuranceDueDate],
          ];
          for (const [kind, dueDate] of docs) {
               if (!dueDate) continue;
               const daysLeft = daysBetween(today, dueDate);
               const level = reminderLevel(daysLeft, windowDays);
               if (level === "AMAN") continue;
               result.push({ vehicleId: v.id, plate: v.plate, model: v.model, kind, dueDate, daysLeft, level });
          }
     }
     return result.sort((a, b) => a.daysLeft - b.daysLeft || a.plate.localeCompare(b.plate));
}