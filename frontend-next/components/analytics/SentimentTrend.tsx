"use client";

import { motion } from "framer-motion";
import { clsx } from "clsx";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface SentimentTrendProps {
  symbol?: string;
  data?: { date: string; score: number }[];
  loading?: boolean;
  className?: string;
}

const defaultData = [
  { date: "Mon", score: 52 },
  { date: "Tue", score: 58 },
  { date: "Wed", score: 55 },
  { date: "Thu", score: 63 },
  { date: "Fri", score: 61 },
  { date: "Sat", score: 67 },
  { date: "Sun", score: 65 },
];

function TrendTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const score = payload[0].value;
  return (
    <div className="bg-card/95 backdrop-blur-xl border border-border rounded-xl px-3 py-2 shadow-2xl">
      <p className="text-[10px] text-muted mb-0.5">{label}</p>
      <p className="text-sm font-bold font-mono text-foreground">{score}</p>
    </div>
  );
}

export function SentimentTrend({
  symbol = "RELIANCE",
  data,
  loading = false,
  className,
}: SentimentTrendProps) {
  const chartData = data || defaultData;
  const latest = chartData[chartData.length - 1]?.score || 50;
  const first = chartData[0]?.score || 50;
  const change = latest - first;
  const isUp = change > 0;
  const isDown = change < 0;

  if (loading) {
    return (
      <div className={clsx("rounded-2xl border border-border bg-card/40 p-5", className)}>
        <div className="h-4 w-32 bg-border rounded animate-pulse mb-4" />
        <div className="h-[120px] bg-border/30 rounded-xl animate-pulse" />
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={clsx(
        "rounded-2xl border border-border bg-card/40 p-5",
        className
      )}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-muted uppercase tracking-wider">
            Sentiment Trend
          </span>
          <span className="text-[10px] text-muted font-mono">{symbol}</span>
        </div>
        <div className="flex items-center gap-1">
          {isUp ? (
            <TrendingUp size={12} className="text-success" />
          ) : isDown ? (
            <TrendingDown size={12} className="text-danger" />
          ) : (
            <Minus size={12} className="text-warning" />
          )}
          <span
            className={clsx(
              "text-[11px] font-bold font-mono",
              isUp && "text-success",
              isDown && "text-danger",
              !isUp && !isDown && "text-warning"
            )}
          >
            {isUp ? "+" : ""}{change.toFixed(0)}
          </span>
        </div>
      </div>

      <div className="h-[120px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="sentimentGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity={0.25} />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
            <XAxis
              dataKey="date"
              stroke="var(--secondary)"
              tick={{ fill: "var(--muted)", fontSize: 10 }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              domain={[20, 100]}
              stroke="var(--secondary)"
              tick={{ fill: "var(--muted)", fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v) => `${v}`}
              width={30}
            />
            <Tooltip content={<TrendTooltip />} />
            <Area
              type="monotone"
              dataKey="score"
              stroke="var(--primary)"
              strokeWidth={2}
              fill="url(#sentimentGradient)"
              animationDuration={800}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
