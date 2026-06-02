"use client";

import { useMemo } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { generateTimeline, symbolRange } from "@/lib/symbol-hash";

interface VolatilityTrendChartProps {
  symbol?: string;
  riskScore?: number;
  loading?: boolean;
  className?: string;
}

const RISK_THRESHOLD = 50;

export function VolatilityTrendChart({
  symbol = "RELIANCE",
  riskScore = 35,
  loading = false,
  className,
}: VolatilityTrendChartProps) {
  const chartData = useMemo(() => {
    const base = generateTimeline(symbol, 100, 20, 15, 75, 0.25);
    const last = base[base.length - 1];
    const adjustment = riskScore - last.value;
    return base.map((p, i) => ({
      label: p.label,
      volatility: Math.round((p.value + adjustment * ((i + 1) / base.length)) * 10) / 10,
      risk: Math.round((symbolRange(symbol, 200 + i, 5, 40) + (riskScore - 20) * ((i + 1) / base.length)) * 10) / 10,
    }));
  }, [symbol, riskScore]);

  const currentVol = chartData[chartData.length - 1]?.volatility ?? 0;
  const prevVol = chartData[0]?.volatility ?? 0;
  const volUp = currentVol >= prevVol;

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-6">
        <div className="h-5 w-36 bg-border rounded animate-pulse mb-6" />
        <div className="h-[180px] bg-border/30 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <motion.div
      key={`vol-${symbol}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className={className}>
        <CardHeader>
          <CardTitle>
            Volatility Trend
            <span className="text-xs font-normal text-muted ml-2">{symbol}</span>
          </CardTitle>
          <div className="flex items-center gap-2 text-[10px] font-mono">
            <span className={volUp ? "text-danger" : "text-success"}>
              {volUp ? <TrendingUp size={12} className="inline" /> : <TrendingDown size={12} className="inline" />}
              {currentVol.toFixed(1)}%
            </span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <defs>
                  <linearGradient id={`volGrad-${symbol}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--danger)" stopOpacity={0.2} />
                    <stop offset="100%" stopColor="var(--danger)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id={`riskGrad-${symbol}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--warning)" stopOpacity={0.15} />
                    <stop offset="100%" stopColor="var(--warning)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" stroke="var(--secondary)" tick={{ fill: "var(--muted)", fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--secondary)" tick={{ fill: "var(--muted)", fontSize: 9 }} tickLine={false} axisLine={false} domain={[0, 100]} width={25} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    return (
                      <div className="bg-card/95 backdrop-blur-xl border border-border rounded-xl px-3 py-2 shadow-2xl text-[11px]">
                        <p className="text-muted mb-1">{label}</p>
                        {payload.map((p: any, i2) => (
                          <p key={`${p.name}-${i2}`} style={{ color: p.color }} className="font-mono font-semibold">
                            {p.name}: {p.value.toFixed(1)}
                          </p>
                        ))}
                      </div>
                    );
                  }}
                />
                <ReferenceLine y={RISK_THRESHOLD} stroke="var(--warning)" strokeDasharray="3 3" strokeOpacity={0.4} />
                <Area type="monotone" dataKey="volatility" stroke="var(--danger)" strokeWidth={1.5} fill={`url(#volGrad-${symbol})`} dot={false} />
                <Area type="monotone" dataKey="risk" stroke="var(--warning)" strokeWidth={1.5} fill={`url(#riskGrad-${symbol})`} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
