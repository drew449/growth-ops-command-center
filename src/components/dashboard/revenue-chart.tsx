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
import { formatCurrency, formatMonthLabel } from "@/lib/utils";
import type { MonthlyRevenuePoint } from "@/lib/data/types";

export function RevenueChart({ data }: { data: MonthlyRevenuePoint[] }) {
  const chartData = data.map((d) => ({
    month: formatMonthLabel(d.month),
    Won: d.wonCents / 100,
    Lost: d.lostCents / 100,
  }));

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-neutral-200 dark:stroke-neutral-800" />
        <XAxis dataKey="month" tickLine={false} axisLine={false} fontSize={12} />
        <YAxis
          tickLine={false}
          axisLine={false}
          fontSize={12}
          tickFormatter={(v) => formatCurrency(v * 100, { compact: true })}
          width={64}
        />
        <Tooltip
          formatter={(value) => formatCurrency(Number(value) * 100)}
          contentStyle={{ borderRadius: 8, fontSize: 13 }}
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="Won" fill="#10b981" radius={[4, 4, 0, 0]} />
        <Bar dataKey="Lost" fill="#f87171" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}
