import { describe, expect, it } from "vitest";
import { buildRevenueExpenseBuckets, sumAmountsInRange } from "./report-calc";
import { parseReportPeriod } from "./params";

describe("report calculations", () => {
  it("uses inclusive date ranges for totals", () => {
    const rows = [
      { date: "2026-12-01", amount: BigInt(10) },
      { date: "2026-12-02", amount: BigInt(20) },
      { date: "2026-12-03", amount: BigInt(40) },
    ];

    expect(sumAmountsInRange(rows, "2026-12-02", "2026-12-03")).toBe(BigInt(60));
  });

  it("fills daily chart gaps and adds HPP to operating expenses", () => {
    const buckets = buildRevenueExpenseBuckets(
      [{ date: "2026-12-01", amount: BigInt(2_000_000) }],
      [{ date: "2026-12-01", amount: BigInt(500_000) }],
      [{ date: "2026-12-03", amount: BigInt(250_000) }],
      "2026-12-01",
      "2026-12-03",
    );

    expect(buckets).toEqual([
      { label: "2026-12-01", revenue: 2, expenses: 0.5 },
      { label: "2026-12-02", revenue: 0, expenses: 0 },
      { label: "2026-12-03", revenue: 0, expenses: 0.25 },
    ]);
  });

  it("groups longer periods by month", () => {
    const buckets = buildRevenueExpenseBuckets(
      [{ date: "2026-12-31", amount: BigInt(3_000_000) }],
      [],
      [],
      "2026-12-01",
      "2027-02-01",
    );

    expect(buckets.map((bucket) => bucket.label)).toEqual(["2026-12", "2027-01", "2027-02"]);
    expect(buckets[0]?.revenue).toBe(3);
  });

  it("rejects incomplete or reversed date ranges and defaults to this month", () => {
    expect(parseReportPeriod({}, "2026-12-18")).toEqual({
      period: { from: "2026-12-01", to: "2026-12-18" },
      error: null,
    });
    expect(parseReportPeriod({ from: "2026-12-02" }, "2026-12-18").error).toContain("Rentang");
    expect(parseReportPeriod({ from: "2026-12-19", to: "2026-12-18" }, "2026-12-18").error).toContain("awal");
  });
});
