import { describe, expect, it } from "vitest";
import { parseFinanceLedgerParams } from "./params";

describe("parseFinanceLedgerParams", () => {
     it("menerima rentang tanggal valid dan merapikan nomor halaman", () => {
          expect(parseFinanceLedgerParams({ from: "2026-12-01", to: "2026-12-31", page: "3" })).toEqual({
               from: "2026-12-01",
               to: "2026-12-31",
               page: 3,
               rangeError: null,
          });
     });

     it("menandai tanggal kalender yang tidak valid", () => {
          expect(parseFinanceLedgerParams({ from: "2026-02-31" }).rangeError).toBe("Rentang tanggal tidak valid.");
     });

     it("menandai rentang terbalik dan tidak menerima halaman di bawah satu", () => {
          expect(parseFinanceLedgerParams({ from: "2026-12-31", to: "2026-12-01", page: "0" })).toEqual({
               from: "2026-12-31",
               to: "2026-12-01",
               page: 1,
               rangeError: "Tanggal awal tidak boleh melewati tanggal akhir.",
          });
     });
});
