import { describe, expect, it } from "vitest";
import {
     dmy,
     findConflicts,
     isValidMonth,
     monthDays,
     monthLabel,
     rangesOverlap,
     shiftMonth,
     type ExistingAssignment,
} from "./schedule-calc";

const existing: ExistingAssignment[] = [
     { id: "a1", vehicleId: "v1", driverId: "d1", start: "2026-12-10", end: "2026-12-15", bookingCode: "BKG-2026-0001" },
];

describe("schedule-calc", () => {
     it("rentang yang tumpang tindih sebagian bentrok", () => {
          expect(rangesOverlap({ start: "2026-12-01", end: "2026-12-05" }, { start: "2026-12-04", end: "2026-12-08" })).toBe(true);
     });

     it("bersinggungan di satu hari tetap bentrok", () => {
          expect(rangesOverlap({ start: "2026-12-01", end: "2026-12-05" }, { start: "2026-12-05", end: "2026-12-07" })).toBe(true);
     });

     it("rentang berurutan tanpa tumpang tindih tidak bentrok", () => {
          expect(rangesOverlap({ start: "2026-12-01", end: "2026-12-05" }, { start: "2026-12-06", end: "2026-12-07" })).toBe(false);
     });

     it("mendeteksi bentrok kendaraan yang sama", () => {
          const res = findConflicts({ vehicleId: "v1", driverId: null, start: "2026-12-14", end: "2026-12-20" }, existing);
          expect(res).toHaveLength(1);
          expect(res[0]?.kind).toBe("VEHICLE");
          expect(res[0]?.bookingCode).toBe("BKG-2026-0001");
     });

     it("mendeteksi bentrok driver yang sama, dan keduanya bila sama-sama bentrok", () => {
          const onlyDriver = findConflicts({ vehicleId: "v2", driverId: "d1", start: "2026-12-12", end: "2026-12-12" }, existing);
          expect(onlyDriver.map((c) => c.kind)).toEqual(["DRIVER"]);
          const both = findConflicts({ vehicleId: "v1", driverId: "d1", start: "2026-12-12", end: "2026-12-12" }, existing);
          expect(both.map((c) => c.kind)).toEqual(["VEHICLE", "DRIVER"]);
     });

     it("mengabaikan penugasan dirinya sendiri saat diubah", () => {
          const res = findConflicts({ id: "a1", vehicleId: "v1", driverId: "d1", start: "2026-12-10", end: "2026-12-16" }, existing);
          expect(res).toHaveLength(0);
     });

     it("beda kendaraan dan driver, atau null, tidak bentrok", () => {
          expect(findConflicts({ vehicleId: "v9", driverId: "d9", start: "2026-12-10", end: "2026-12-15" }, existing)).toHaveLength(0);
          expect(findConflicts({ vehicleId: null, driverId: null, start: "2026-12-10", end: "2026-12-15" }, existing)).toHaveLength(0);
     });

     it("jumlah hari dalam bulan, termasuk Februari kabisat", () => {
          expect(monthDays("2026-12")).toHaveLength(31);
          expect(monthDays("2026-02")).toHaveLength(28);
          expect(monthDays("2028-02")).toHaveLength(29);
          expect(monthDays("2026-12")[0]).toBe("2026-12-01");
     });

     it("pindah bulan melewati pergantian tahun", () => {
          expect(shiftMonth("2026-12", 1)).toBe("2027-01");
          expect(shiftMonth("2026-01", -1)).toBe("2025-12");
          expect(shiftMonth("2026-05", 0)).toBe("2026-05");
     });

     it("validasi dan label bulan, format tanggal", () => {
          expect(isValidMonth("2026-12")).toBe(true);
          expect(isValidMonth("2026-13")).toBe(false);
          expect(isValidMonth("abc")).toBe(false);
          expect(monthLabel("2026-12")).toBe("Desember 2026");
          expect(dmy("2026-12-05")).toBe("05/12/2026");
     });
});