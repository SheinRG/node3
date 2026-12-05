"use client";

import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatINR, type Estimate } from "@/lib/estimation";
import { categoryChartData, describeShares } from "./chart-data";

/** Donut of cost by category + material vs labour bars. */
export function CostCharts({ estimate }: { estimate: Estimate }) {
  const data = categoryChartData(estimate.categories);
  if (data.length === 0) return null;
  return (
    <figure aria-label={`Cost by category: ${describeShares(data, formatINR)}`} className="grid gap-4 sm:grid-cols-2">
      <div className="h-48">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="90%" paddingAngle={2} stroke="none">
              {data.map((d) => (
                <Cell key={d.category} fill={d.color} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => formatINR(Number(v))} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="h-48">
        <ResponsiveContainer>
          <BarChart data={data} layout="vertical" margin={{ left: 8 }}>
            <XAxis type="number" hide />
            <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11 }} />
            <Tooltip formatter={(v) => formatINR(Number(v))} />
            <Bar dataKey="material" stackId="a" name="Material" fill="#C2410C" />
            <Bar dataKey="labour" stackId="a" name="Labour" fill="#3F5A4A" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </figure>
  );
}
