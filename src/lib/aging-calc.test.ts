import { describe, expect, it } from "vitest";
import { agingBucket, overdueDays, reconciliationDifference } from "./aging-calc";

describe("aging-calc", () => {
     it("memisahkan belum jatuh tempo dari keterlambatan", () => {
          expect(agingBucket("2026-12-19", "2026-12-18")).toBe("BELUM_JATUH_TEMPO");
          expect(agingBucket("2026-12-18", "2026-12-18")).toBe("BELUM_JATUH_TEMPO");
          expect(agingBucket("2026-12-17", "2026-12-18")).toBe("1_30");
     });

     it("memetakan hari terlambat ke kelompok yang benar termasuk batas", () => {
          expect(overdueDays("2026-12-01", "2026-12-31")).toBe(30);
          expect(agingBucket("2026-12-01", "2026-12-31")).toBe("1_30");
          expect(agingBucket("2026-11-17", "2026-12-18")).toBe("31_60");
          expect(agingBucket("2026-09-19", "2026-12-18")).toBe("61_90");
          expect(agingBucket("2026-09-18", "2026-12-18")).toBe("LEBIH_90");
     });

     it("menandai tagihan lama tanpa due date dan menghitung selisih saldo", () => {
          expect(agingBucket(null, "2026-12-18")).toBe("TANPA_TANGGAL");
          expect(reconciliationDifference(BigInt(900), BigInt(1000))).toBe(BigInt(-100));
     });
});
