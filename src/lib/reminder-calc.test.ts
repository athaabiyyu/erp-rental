import { describe, expect, it } from "vitest";
import { buildReminders, daysBetween, describeDays, reminderLevel, type VehicleDocDates } from "./reminder-calc";

const TODAY = "2026-12-16";

function vehicle(over: Partial<VehicleDocDates>): VehicleDocDates {
     return {
          id: "v1",
          plate: "N 1 AA",
          model: "Avanza",
          status: "TERSEDIA",
          taxDueDate: null,
          stnkDueDate: null,
          kirDueDate: null,
          insuranceDueDate: null,
          ...over,
     };
}

describe("reminder-calc", () => {
     it("selisih hari, termasuk lintas bulan, tahun kabisat, dan negatif", () => {
          expect(daysBetween("2026-12-16", "2026-12-16")).toBe(0);
          expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
          expect(daysBetween("2028-02-28", "2028-03-01")).toBe(2);
          expect(daysBetween("2026-12-16", "2026-12-10")).toBe(-6);
     });

     it("batas level: lewat, segera, aman", () => {
          expect(reminderLevel(-1)).toBe("LEWAT");
          expect(reminderLevel(0)).toBe("SEGERA");
          expect(reminderLevel(30)).toBe("SEGERA");
          expect(reminderLevel(31)).toBe("AMAN");
     });

     it("teks sisa hari", () => {
          expect(describeDays(-3)).toBe("Lewat 3 hari");
          expect(describeDays(0)).toBe("Hari ini");
          expect(describeDays(1)).toBe("Besok");
          expect(describeDays(12)).toBe("12 hari lagi");
     });

     it("hanya memuat yang lewat atau dalam 30 hari, tanggal kosong dan aman dilewati", () => {
          const res = buildReminders(
               [vehicle({ taxDueDate: "2026-12-10", stnkDueDate: "2027-01-15", kirDueDate: "2027-01-16", insuranceDueDate: null })],
               TODAY,
          );
          expect(res.map((r) => [r.kind, r.daysLeft, r.level])).toEqual([
               ["PAJAK", -6, "LEWAT"],
               ["STNK", 30, "SEGERA"],
          ]);
     });

     it("kendaraan NONAKTIF tidak masuk pengingat", () => {
          const res = buildReminders([vehicle({ status: "NONAKTIF", taxDueDate: "2026-12-01" })], TODAY);
          expect(res).toHaveLength(0);
     });

     it("diurutkan dari yang paling mendesak, beberapa dokumen satu kendaraan jadi beberapa baris", () => {
          const res = buildReminders(
               [
                    vehicle({ id: "v1", plate: "N 1 AA", taxDueDate: "2026-12-10", stnkDueDate: "2027-01-15" }),
                    vehicle({ id: "v2", plate: "N 2 BB", kirDueDate: "2026-12-20" }),
               ],
               TODAY,
          );
          expect(res.map((r) => `${r.plate}:${r.kind}`)).toEqual(["N 1 AA:PAJAK", "N 2 BB:KIR", "N 1 AA:STNK"]);
     });

     it("jendela pengingat bisa diubah", () => {
          const v = vehicle({ taxDueDate: "2026-12-30" });
          expect(buildReminders([v], TODAY, 7)).toHaveLength(0);
          expect(buildReminders([v], TODAY, 14)).toHaveLength(1);
     });

     it("tanpa kendaraan menghasilkan daftar kosong", () => {
          expect(buildReminders([], TODAY)).toEqual([]);
     });
});