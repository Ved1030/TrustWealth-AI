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
import { Zap, TrendingUp, TrendingDown } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { generateTimeline } from "@/lib/symbol-hash";

interface IntradayMomentumChartProps {
  symbol?: string;
  sentimentScore?: number;
  loading?: boolean;
  className?: string;
}

export function IntradayMomentumChart({
  symbol = "RELIANCE",
  sentimentScore = 50,
  loading = false,
  className,
}: IntradayMomentumChartProps) {
  const chartData = useMemo(() => {
    const base = generateTimeline(symbol, 2500, 24, -0.8, 0.8, 0.2);
    const last = base[base.length - 1];
    const adj = (sentimentScore - 50) / 50 - last.value;
    return base.map((p, i) => {
      const momentum = Math.round((p.value + adj * ((i + 1) / base.length)) * 1000) / 1000;
      return {
        time: `${String(Math.floor(i * 60 / 24)).padStart(2, "0")}:${String((i * 60 / 24) % 60).padStart(2, "0")}`,
        momentum,
        bullish: momentum > 0 ? momentum : 0,
        bearish: momentum < 0 ? Math.abs(momentum) : 0,
      };
    });
  }, [symbol, sentimentScore]);

  const current = chartData[chartData.length - 1]?.momentum ?? 0;
  const bullish = current > 0;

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
      key={`momentum-${symbol}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className={className}>
        <CardHeader>
          <CardTitle>
            <div className="flex items-center gap-2">
              <Zap size={14} className="text-primary" />
              Intraday Momentum
            </div>
          </CardTitle>
          <div className="flex items-center gap-2 text-[10px] font-mono">
            {bullish ? (
              <span className="text-success flex items-center gap-1"><TrendingUp size={10} /> Bullish</span>
            ) : (
              <span className="text-danger flex items-center gap-1"><TrendingDown size={10} /> Bearish</span>
            )}
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-[180px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 5 }}>
                <defs>
                  <linearGradient id={`momBull-${symbol}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--success)" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="var(--success)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id={`momBear-${symbol}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--danger)" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="var(--danger)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="time" stroke="var(--secondary)" tick={{ fill: "var(--muted)", fontSize: 9 }} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--secondary)" tick={{ fill: "var(--muted)", fontSize: 9 }} tickLine={false} axisLine={false} width={30} tickFormatter={(v: number) => `${(v * 100).toFixed(0)}`} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload?.length) return null;
                    const val = payload[0].payload.momentum;
                    return (
                      <div className="bg-card/95 backdrop-blur-xl border border-border rounded-xl px-3 py-2 shadow-2xl">
                        <p className="text-[10px] text-muted">{label}</p>
                        <p className={`text-[11px] font-bold font-mono ${val >= 0 ? "text-success" : "text-danger"}`}>
                          {val >= 0 ? "+" : ""}{(val * 100).toFixed(1)}%
                        </p>
                      </div>
                    );
                  }}
                />
                <ReferenceLine y={0} stroke="var(--border)" strokeOpacity={0.5} />
                <Area type="monotone" dataKey="bullish" stroke="var(--success)" strokeWidth={1.5} fill={`url(#momBull-${symbol})`} dot={false} />
                <Area type="monotone" dataKey="bearish" stroke="var(--danger)" strokeWidth={1.5} fill={`url(#momBear-${symbol})`} dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
