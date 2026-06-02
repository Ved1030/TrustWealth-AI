"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Activity, BarChart3, AlertTriangle, BrainCircuit } from "lucide-react";
import { clsx } from "clsx";
import { AreaChart, Area, ResponsiveContainer } from "recharts";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import type { MarketOverview, MarketIndex } from "@/services/market-types";

const formatPrice = (v: number, symbol: string) => {
  if (["BTC", "GOLD"].includes(symbol)) return v >= 1000 ? `₹${(v / 1000).toFixed(1)}K` : `₹${v.toFixed(0)}`;
  if (["USD/INR"].includes(symbol)) return v.toFixed(2);
  if (["INDIA VIX"].includes(symbol)) return v.toFixed(2);
  if (["CRUDE OIL"].includes(symbol)) return `₹${v.toFixed(0)}`;
  return v >= 10000 ? `${(v / 1000).toFixed(1)}K` : v.toFixed(0);
};

function MiniChart({ data, isUp }: { data: number[]; isUp: boolean }) {
  const chartData = useMemo(() => data.map((v, i) => ({ v, i })), [data]);
  if (!data.length) return <div className="h-12 flex items-center justify-center text-[10px] text-muted">No data</div>;
  return (
    <div className="h-12">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 2, right: 0, bottom: 2, left: 0 }}>
          <defs>
            <linearGradient id={`miniG-${Math.random()}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isUp ? "var(--success)" : "var(--danger)"} stopOpacity={0.3} />
              <stop offset="100%" stopColor={isUp ? "var(--success)" : "var(--danger)"} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area type="monotone" dataKey="v" stroke={isUp ? "var(--success)" : "var(--danger)"} strokeWidth={1.2} fill={`url(#miniG-${Math.random()})`} dot={false} isAnimationActive={true} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function IndexCard({ item, index }: { item: MarketIndex; index: number }) {
  const isUp = item.change_percent >= 0;
  const isHighVol = item.volatility === "High";
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.04 }}
      className={clsx(
        "relative rounded-xl border p-3 transition-all duration-300 hover:border-border/80",
        "glass",
        isUp ? "hover:shadow-[0_0_20px_rgba(0,255,156,0.05)]" : "hover:shadow-[0_0_20px_rgba(255,77,77,0.05)]",
      )}
    >
      <div className="flex items-start justify-between mb-1.5">
        <span className={clsx("text-[11px] font-bold tracking-tight", item.symbol === "NIFTY 50" || item.symbol === "SENSEX" || item.symbol === "BANKNIFTY" ? "text-primary" : "text-foreground")}>
          {item.symbol}
        </span>
        <div className="flex items-center gap-1">
          {isUp ? <TrendingUp size={10} className="text-success" /> : <TrendingDown size={10} className="text-danger" />}
          <span className={clsx("text-[11px] font-bold font-mono", isUp ? "text-success" : "text-danger")}>
            {isUp ? "+" : ""}{item.change_percent.toFixed(2)}%
          </span>
        </div>
      </div>
      <div className="text-lg font-bold font-mono text-foreground tracking-tight mb-2">
        {formatPrice(item.price, item.symbol)}
      </div>
      <MiniChart data={item.intraday} isUp={isUp} />
      <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-border/50">
        <span className={clsx("text-[9px] font-semibold px-1.5 py-0.5 rounded", isUp ? "text-success bg-success/5" : "text-danger bg-danger/5")}>
          {item.momentum}
        </span>
        <span className={clsx("text-[9px] font-semibold px-1.5 py-0.5 rounded", isHighVol ? "text-warning bg-warning/5" : "text-muted bg-white/[0.03]")}>
          {item.volatility}
        </span>
      </div>
    </motion.div>
  );
}

export function LiveMarketOverview({ data, loading }: { data: MarketOverview | null; loading: boolean }) {
  if (loading || !data) {
    return (
      <Card>
        <CardHeader><CardTitle><div className="flex items-center gap-2"><Activity size={16} className="text-primary" />Live Market Overview</div></CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {Array.from({ length: 11 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-border bg-card/60 p-3 animate-pulse">
                <div className="h-3 w-16 bg-border/50 rounded mb-2" />
                <div className="h-5 w-20 bg-border/50 rounded mb-2" />
                <div className="h-12 bg-border/30 rounded mb-1" />
                <div className="h-2 w-12 bg-border/30 rounded" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle><div className="flex items-center gap-2"><Activity size={16} className="text-primary" />Live Market Overview</div></CardTitle>
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
          <span className="text-[10px] text-muted font-mono">Live</span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {data.indices.map((item, i) => (
            <IndexCard key={`${item.symbol}-${i}`} item={item} index={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
          <div className="rounded-xl border border-border bg-card/40 p-3">
            <div className="flex items-center gap-2 mb-2">
              <BarChart3 size={12} className="text-primary" />
              <span className="text-[10px] font-semibold text-muted uppercase tracking-wider">Market Breadth</span>
            </div>
            <div className="flex items-center gap-4">
              <div><span className="text-xs text-muted">Advances</span><div className="text-sm font-bold text-success">{data.breadth.advances}</div></div>
              <div className="w-px h-8 bg-border" />
              <div><span className="text-xs text-muted">Declines</span><div className="text-sm font-bold text-danger">{data.breadth.declines}</div></div>
              <div className="w-px h-8 bg-border" />
              <div><span className="text-xs text-muted">Ratio</span><div className="text-sm font-bold text-foreground font-mono">{data.breadth.ratio.toFixed(2)}</div></div>
            </div>
            <div className="mt-2 h-1.5 bg-border rounded-full overflow-hidden flex">
              <div className="h-full bg-success transition-all" style={{ width: `${data.breadth.advance_percent}%` }} />
              <div className="h-full bg-danger transition-all" style={{ width: `${data.breadth.decline_percent}%` }} />
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card/40 p-3">
            <div className="flex items-center gap-2 mb-2">
              <BrainCircuit size={12} className="text-primary" />
              <span className="text-[10px] font-semibold text-muted uppercase tracking-wider">AI Market Mood</span>
            </div>
            <div className={clsx("text-lg font-bold", data.market_mood.includes("Bullish") ? "text-success" : data.market_mood.includes("Bearish") ? "text-danger" : "text-warning")}>{data.market_mood}</div>
            <p className="text-[10px] text-muted mt-1 leading-relaxed">{data.ai_summary}</p>
          </div>
          <div className="rounded-xl border border-border bg-card/40 p-3">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle size={12} className="text-warning" />
              <span className="text-[10px] font-semibold text-muted uppercase tracking-wider">Advance/Decline</span>
            </div>
            <div className="text-lg font-bold text-foreground font-mono">{data.breadth.ratio.toFixed(2)}</div>
            <p className="text-[10px] text-muted mt-1">{data.breadth.advance_percent}% stocks advancing, {data.breadth.decline_percent}% declining</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
