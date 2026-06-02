"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { memo } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";

interface Allocation {
  name: string;
  value: number;
  color: string;
}

interface AllocationChartProps {
  data?: Allocation[];
  loading?: boolean;
}

const defaultData: Allocation[] = [
  { name: "Large Cap", value: 60, color: "var(--cyan)" },
  { name: "Mid Cap", value: 25, color: "var(--purple)" },
  { name: "Small Cap", value: 10, color: "var(--pink)" },
  { name: "ETF", value: 5, color: "var(--emerald)" },
];

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-card/95 backdrop-blur-xl border border-border rounded-xl px-4 py-3 shadow-2xl">
      <div className="flex items-center gap-2 mb-1">
        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }} />
        <p className="text-xs font-medium text-foreground">{d.name}</p>
      </div>
      <p className="text-sm font-bold text-foreground font-mono">{d.value}% allocation</p>
    </div>
  );
}

export const AllocationChart = memo(function AllocationChart({ data, loading }: AllocationChartProps) {
  const chartData = data || defaultData;

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-6">
        <div className="h-5 w-32 bg-border rounded animate-pulse mb-6" />
        <div className="h-[250px] bg-border/30 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sector Allocation</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={65}
                outerRadius={90}
                dataKey="value"
                animationDuration={600}
                animationEasing="ease-out"
              >
                {chartData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.color}
                    stroke="transparent"
                  />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-4">
          {chartData.map((item, i) => (
            <div
              key={`${item.name}-${i}`}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.02] border border-border/50"
            >
              <div
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-medium text-muted-foreground truncate">{item.name}</p>
              </div>
              <p className="text-xs font-bold text-foreground font-mono">{item.value}%</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
});
