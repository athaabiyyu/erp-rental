import { addDaysToInput } from "../../lib/date-input";
import { daysBetween } from "../../lib/reminder-calc";

export type DateAmount = { date: string; amount: bigint };
export type RevenueExpenseBucket = {
  label: string;
  revenue: number;
  expenses: number;
};

export function sumAmountsInRange(rows: DateAmount[], from: string, to: string): bigint {
  return rows.reduce(
    (total, row) => (row.date >= from && row.date <= to ? total + row.amount : total),
    BigInt(0),
  );
}

export function buildRevenueExpenseBuckets(
  revenueRows: DateAmount[],
  hppRows: DateAmount[],
  operatingExpenseRows: DateAmount[],
  from: string,
  to: string,
): RevenueExpenseBucket[] {
  const monthly = daysBetween(from, to) >= 62;
  const values = new Map<string, { revenue: bigint; expenses: bigint }>();
  const add = (date: string, amount: bigint, field: "revenue" | "expenses") => {
    if (date < from || date > to) return;
    const key = monthly ? date.slice(0, 7) : date;
    const value = values.get(key) ?? { revenue: BigInt(0), expenses: BigInt(0) };
    value[field] += amount;
    values.set(key, value);
  };

  for (const row of revenueRows) add(row.date, row.amount, "revenue");
  for (const row of hppRows) add(row.date, row.amount, "expenses");
  for (const row of operatingExpenseRows) add(row.date, row.amount, "expenses");

  const keys: string[] = [];
  if (monthly) {
    let cursor = `${from.slice(0, 7)}-01`;
    const lastMonth = to.slice(0, 7);
    while (cursor.slice(0, 7) <= lastMonth) {
      keys.push(cursor.slice(0, 7));
      cursor = addDaysToInput(cursor, 32).slice(0, 7) + "-01";
    }
  } else {
    let cursor = from;
    while (cursor <= to) {
      keys.push(cursor);
      cursor = addDaysToInput(cursor, 1);
    }
  }

  return keys.map((key) => {
    const value = values.get(key) ?? { revenue: BigInt(0), expenses: BigInt(0) };
    return {
      label: key,
      revenue: Number(value.revenue) / 1_000_000,
      expenses: Number(value.expenses) / 1_000_000,
    };
  });
}
