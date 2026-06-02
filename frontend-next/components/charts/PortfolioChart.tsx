"use client";

import { useState } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";

interface ChartData {
  date: string;
  price: number;
}

interface PortfolioChartProps {
  data: ChartData[];
  symbol: string;
  loading?: boolean;
  height?: number;
}

const ranges = ["1D", "1W", "1M", "3M", "6M", "1Y"] as const;

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-card/95 backdrop-blur-xl border border-border rounded-xl px-4 py-3 shadow-2xl shadow-black/50">
      <p className="text-xs font-medium text-muted mb-1">{label}</p>
      <p className="text-sm font-bold text-primary font-mono">
        ₹{Number(payload[0].value).toLocaleString("en-IN", { minimumFractionDigits: 2 })}
      </p>
    </div>
  );
}

export function PortfolioChart({ data, symbol, loading, height = 300 }: PortfolioChartProps) {
  const [range, setRange] = useState<string>("1M");

  const filtered = (() => {
    if (!data?.length) return [];
    const map: Record<string, number> = {
      "1D": 1, "1W": 7, "1M": 30, "3M": 90, "6M": 180, "1Y": 365,
    };
    const days = map[range] || 30;
    return data.slice(-days);
  })();

  const startPrice = filtered[0]?.price ?? 0;
  const endPrice = filtered[filtered.length - 1]?.price ?? 0;
  const isUp = endPrice >= startPrice;
  const changePercent = startPrice ? ((endPrice - startPrice) / startPrice * 100).toFixed(2) : "0.00";

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="space-y-1">
            <div className="h-4 w-16 bg-border rounded animate-pulse" />
            <div className="h-6 w-32 bg-border rounded animate-pulse" />
            <div className="h-3 w-20 bg-border rounded animate-pulse mt-1" />
          </div>
        </div>
        <div className={`h-[300px] bg-border/30 rounded-xl animate-pulse`} />
      </div>
    );
  }

  if (!data?.length) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-6 flex items-center justify-center h-[400px]">
        <p className="text-sm text-muted">No chart data available</p>
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 w-full">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <CardTitle>{symbol}</CardTitle>
              <span className={clsx(
                "text-xs font-semibold px-2 py-0.5 rounded-full border",
                isUp
                  ? "text-success bg-success/10 border-success/20"
                  : "text-danger bg-danger/10 border-danger/20"
              )}>
                {isUp ? "+" : ""}{changePercent}%
              </span>
            </div>
            <p className="text-2xl font-bold text-foreground font-mono">
              ₹{endPrice.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="flex gap-1 bg-deep p-1 rounded-lg border border-border">
            {ranges.map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={clsx(
                  "px-3 py-1.5 text-xs font-semibold rounded-md transition-all duration-200",
                  range === r
                    ? "bg-primary text-primary-foreground shadow-[0_0_10px_rgba(0,229,255,0.3)]"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div style={{ height }}>
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={filtered} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
              <defs>
                <linearGradient id="portfolioGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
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
                tick={{ fill: "var(--muted)", fontSize: 11, fontFamily: "inherit" }}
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
                tick={{ fill: "var(--muted)", fontSize: 11, fontFamily: "inherit" }}
                tickLine={false}
                axisLine={false}
                domain={["auto", "auto"]}
                tickFormatter={(val) => `₹${(val / 1000).toFixed(1)}K`}
                width={60}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="price"
                stroke="var(--primary)"
                strokeWidth={2}
                fill="url(#portfolioGradient)"
                animationDuration={600}
                animationEasing="ease-out"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
