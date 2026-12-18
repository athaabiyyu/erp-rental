import { describe, expect, it } from "vitest";
import { costSchema } from "./cost";

const baseCost = {
     category: "BBM",
     description: "Biaya perjalanan",
     amount: "250000",
     costDate: "2026-12-17",
     status: "UTANG",
     vendorId: "vendor-1",
     dueDate: "2026-12-31",
     paidDate: "",
     bankAccountId: "",
     notes: "",
};

describe("costSchema due date", () => {
     it("mewajibkan tanggal jatuh tempo untuk UTANG", () => {
          expect(costSchema.safeParse(baseCost).success).toBe(true);
          expect(costSchema.safeParse({ ...baseCost, dueDate: "" }).success).toBe(false);
     });

     it("tetap mengizinkan due date kosong untuk biaya LUNAS", () => {
          expect(
               costSchema.safeParse({
                    ...baseCost,
                    status: "LUNAS",
                    vendorId: "",
                    dueDate: "",
                    paidDate: "2026-12-17",
               }).success,
          ).toBe(true);
     });
});
