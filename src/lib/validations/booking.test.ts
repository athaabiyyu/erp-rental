import { describe, expect, it } from "vitest";
import { bookingSchema } from "./booking";

const validBooking = {
     customerName: "PT Contoh",
     serviceType: "RENTAL" as const,
     serviceName: "Sewa Hiace",
     startDate: "2026-12-20",
     endDate: "2026-12-21",
     destination: "Malang - Surabaya",
     status: "BARU" as const,
     notes: "",
};

describe("bookingSchema", () => {
     it("accepts and trims customer and custom service names", () => {
          const result = bookingSchema.parse({
               ...validBooking,
               customerName: "  PT Contoh  ",
               serviceName: "  Sewa Hiace  ",
               serviceType: "OTHER",
          });

          expect(result.customerName).toBe("PT Contoh");
          expect(result.serviceName).toBe("Sewa Hiace");
          expect(result.serviceType).toBe("OTHER");
     });

     it("requires customer and service names", () => {
          expect(bookingSchema.safeParse({ ...validBooking, customerName: "" }).success).toBe(false);
          expect(bookingSchema.safeParse({ ...validBooking, serviceName: "" }).success).toBe(false);
     });
});
