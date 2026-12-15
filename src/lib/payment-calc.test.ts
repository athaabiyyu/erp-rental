import { describe, expect, it } from "vitest";
import { isOverpayment, paymentStatus, remainingAmount, totalPaid } from "./payment-calc";

const B = (n: number) => BigInt(n);

describe("payment-calc", () => {
     it("totalPaid menjumlahkan pembayaran aktif saja", () => {
          expect(totalPaid([])).toBe(B(0));
          expect(
               totalPaid([
                    { amount: B(1000000), voidedAt: null },
                    { amount: B(500000) },
                    { amount: B(300000), voidedAt: new Date() },
               ]),
          ).toBe(B(1500000));
     });

     it("remainingAmount tidak pernah negatif", () => {
          expect(remainingAmount(B(2450000), B(1000000))).toBe(B(1450000));
          expect(remainingAmount(B(1000000), B(1000000))).toBe(B(0));
          expect(remainingAmount(B(1000000), B(1500000))).toBe(B(0));
     });

     it("isOverpayment menolak jumlah di atas sisa", () => {
          expect(isOverpayment(B(1450001), B(1450000))).toBe(true);
          expect(isOverpayment(B(1450000), B(1450000))).toBe(false);
          expect(isOverpayment(B(1), B(0))).toBe(true);
     });

     it("status BELUM_BAYAR bila belum ada pembayaran dan belum lewat tempo", () => {
          expect(paymentStatus({ total: B(1000000), paid: B(0), dueDate: "2026-12-20", today: "2026-12-15" })).toBe(
               "BELUM_BAYAR",
          );
     });

     it("status SEBAGIAN bila sebagian terbayar dan belum lewat tempo", () => {
          expect(
               paymentStatus({ total: B(1000000), paid: B(400000), dueDate: "2026-12-20", today: "2026-12-15" }),
          ).toBe("SEBAGIAN");
     });

     it("status LUNAS walau sudah lewat jatuh tempo", () => {
          expect(
               paymentStatus({ total: B(1000000), paid: B(1000000), dueDate: "2026-12-01", today: "2026-12-15" }),
          ).toBe("LUNAS");
     });

     it("status JATUH_TEMPO bila belum lunas dan tanggal tempo sudah lewat", () => {
          expect(paymentStatus({ total: B(1000000), paid: B(0), dueDate: "2026-12-14", today: "2026-12-15" })).toBe(
               "JATUH_TEMPO",
          );
          expect(
               paymentStatus({ total: B(1000000), paid: B(400000), dueDate: "2026-12-14", today: "2026-12-15" }),
          ).toBe("JATUH_TEMPO");
     });

     it("jatuh tempo hari ini belum dihitung lewat", () => {
          expect(paymentStatus({ total: B(1000000), paid: B(0), dueDate: "2026-12-15", today: "2026-12-15" })).toBe(
               "BELUM_BAYAR",
          );
     });
});