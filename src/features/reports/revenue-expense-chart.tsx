"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { RevenueExpenseBucket } from "./report-calc";

export function RevenueExpenseChart({ data }: { data: RevenueExpenseBucket[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} />
          <YAxis
            width={72}
            tick={{ fontSize: 11 }}
            tickFormatter={(value: number) => `${Number(value).toLocaleString("id-ID")} jt`}
          />
          <Tooltip
            formatter={(value) => [`Rp ${Number(value).toLocaleString("id-ID")} jt`]}
            labelFormatter={(label) => `Periode ${label}`}
          />
          <Legend />
          <Bar dataKey="revenue" name="Omzet" fill="#2563eb" radius={[4, 4, 0, 0]} />
          <Bar dataKey="expenses" name="HPP + pengeluaran" fill="#f97316" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
