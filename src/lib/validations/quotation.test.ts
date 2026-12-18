import { describe, expect, it } from "vitest";
import { quotationSchema } from "./quotation";

const quotationWithoutItemDescription = {
     bookingId: "booking-1",
     quotationDate: "2026-12-18",
     validUntil: "2026-12-25",
     discount: "0",
     notes: "",
     groups: [
          {
               periodStart: "",
               periodEnd: "",
               serviceName: "Sewa Avanza",
               route: "",
               items: [{ qty: "2", unitPrice: "150000" }],
          },
     ],
};

describe("quotationSchema", () => {
     it("accepts item rows without a manual description and keeps quantity editable", () => {
          const result = quotationSchema.parse(quotationWithoutItemDescription);

          expect(result.groups[0].serviceName).toBe("Sewa Avanza");
          expect(result.groups[0].items[0]).toEqual({ qty: "2", unitPrice: "150000" });
     });
});
