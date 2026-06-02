"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";

interface VolatilityPoint {
  date: string;
  volatility: number;
  volume?: number;
}

interface VolatilityChartProps {
  data?: VolatilityPoint[];
  loading?: boolean;
}

const defaultData: VolatilityPoint[] = Array.from({ length: 30 }, (_, i) => ({
  date: `2026-0${5 - (i > 10 ? 0 : 0)}-${String(27 - i).padStart(2, "0")}`,
  volatility: 15 + Math.random() * 30,
}));

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card/95 backdrop-blur-xl border border-border rounded-xl px-4 py-3 shadow-2xl">
      <p className="text-xs font-medium text-muted mb-1">{label}</p>
      <p className="text-sm font-bold text-warning font-mono">
        {Number(payload[0].value).toFixed(1)}%
      </p>
    </div>
  );
}

export function VolatilityChart({ data, loading }: VolatilityChartProps) {
  const chartData = data || defaultData;

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-6">
        <div className="h-5 w-36 bg-border rounded animate-pulse mb-6" />
        <div className="h-[250px] bg-border/30 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Volatility Trend</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[250px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
              <defs>
                <linearGradient id="volatilityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--warning)" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="var(--warning)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border)"
                vertical={false}
              />
              <XAxis
                dataKey="date"
                stroke="var(--secondary)"
                tick={{ fill: "var(--muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={40}
                tickFormatter={(val) => {
                  const d = new Date(val);
                  return `${d.getDate()}/${d.getMonth() + 1}`;
                }}
              />
              <YAxis
                stroke="var(--secondary)"
                tick={{ fill: "var(--muted)", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                domain={[0, "auto"]}
                tickFormatter={(val) => `${val.toFixed(0)}%`}
                width={40}
              />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="volatility"
                stroke="var(--warning)"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4, fill: "var(--warning)" }}
                animationDuration={600}
                animationEasing="ease-out"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
