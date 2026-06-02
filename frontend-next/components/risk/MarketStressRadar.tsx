"use client";

import { motion } from "framer-motion";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from "recharts";
import { Activity, AlertTriangle } from "lucide-react";
import type { MarketStressData } from "@/types/risk";

interface Props {
  data: MarketStressData | null;
  loading: boolean;
}

export default function MarketStressRadar({ data, loading }: Props) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-6 w-48 bg-deep rounded" />
          <div className="h-4 w-56 bg-deep rounded" />
          <div className="h-48 bg-deep rounded-xl mt-4" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <Activity className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Market stress data unavailable</p>
      </div>
    );
  }

  const chartData = [
    { metric: "VIX Equiv", value: Math.min(100, data.vix_equivalent * 1.5), fullMark: 100 },
    { metric: "Fear Index", value: Math.min(100, 100 - data.market_breadth), fullMark: 100 },
    { metric: "Liquidity Tight", value: data.liquidity_tightening, fullMark: 100 },
    { metric: "Sector Weak", value: data.sector_weakness, fullMark: 100 },
    { metric: "Momentum Break", value: data.momentum_breakdown, fullMark: 100 },
  ];

  const marketFear = Math.round((100 - data.market_breadth + data.liquidity_tightening + data.sector_weakness) / 3);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.55 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-orange-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500/20 to-red-500/20 border border-orange-500/20 flex items-center justify-center">
              <Activity className="w-5 h-5 text-orange-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Market Stress Radar</h3>
              <p className="text-xs text-muted-foreground">Real-time market fear & instability tracking</p>
            </div>
          </div>
          {marketFear > 50 && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-500/20">
              <AlertTriangle className="w-3 h-3 text-red-400" />
              <span className="text-[10px] font-bold text-red-400">PANIC</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={chartData}>
                <PolarGrid stroke="rgba(255,255,255,0.05)" />
                <PolarAngleAxis dataKey="metric" tick={{ fill: "#64748B", fontSize: 9 }} />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: "#475569", fontSize: 8 }} />
                <Radar name="Stress" dataKey="value" stroke="#FFC857" fill="#FFC857" fillOpacity={0.15} />
                <Tooltip
                  contentStyle={{ background: "#0B1120", border: "1px solid #1E293B", borderRadius: 8 }}
                  itemStyle={{ color: "#F8FAFC" }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-deep border border-border/50">
              <span className="text-xs text-muted-foreground">VIX Equiv</span>
              <span className="text-xs font-bold font-mono" style={{ color: data.vix_equivalent > 25 ? "var(--red)" : data.vix_equivalent > 18 ? "var(--amber)" : "var(--emerald)" }}>
                {data.vix_equivalent}
              </span>
            </div>
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-deep border border-border/50">
              <span className="text-xs text-muted-foreground">Market Breadth</span>
              <span className="text-xs font-bold font-mono" style={{ color: data.market_breadth < 30 ? "var(--red)" : data.market_breadth < 50 ? "var(--amber)" : "var(--emerald)" }}>
                {data.market_breadth}%
              </span>
            </div>
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-deep border border-border/50">
              <span className="text-xs text-muted-foreground">Sector Weakness</span>
              <span className="text-xs font-bold font-mono" style={{ color: data.sector_weakness > 50 ? "var(--red)" : "var(--amber)" }}>
                {data.sector_weakness}%
              </span>
            </div>
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-deep border border-border/50">
              <span className="text-xs text-muted-foreground">Momentum Breakdown</span>
              <span className="text-xs font-bold font-mono" style={{ color: data.momentum_breakdown > 50 ? "var(--red)" : "var(--amber)" }}>
                {data.momentum_breakdown}%
              </span>
            </div>
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-deep border border-border/50">
              <span className="text-xs text-muted-foreground">Liquidity Tightening</span>
              <span className="text-xs font-bold font-mono" style={{ color: data.liquidity_tightening > 50 ? "var(--red)" : "var(--amber)" }}>
                {data.liquidity_tightening}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
