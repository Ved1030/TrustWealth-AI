"use client";

import { motion } from "framer-motion";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp, AlertTriangle } from "lucide-react";
import type { TimelinePoint } from "@/types/risk";

interface Props {
  data: TimelinePoint[];
  loading: boolean;
}

export default function RiskTimeline({ data, loading }: Props) {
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

  if (!data || data.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <TrendingUp className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Risk timeline data unavailable</p>
      </div>
    );
  }

  const chartData = data.map((pt) => ({
    date: pt.date.slice(5, 10),
    volatility: pt.volatility,
    drawdown: pt.drawdown,
  }));

  const peakVol = Math.max(...chartData.map((d) => d.volatility));
  const peakDD = Math.max(...chartData.map((d) => d.drawdown));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.6 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-cyan-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-blue-500/20 border border-cyan-500/20 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">AI Risk Timeline</h3>
              <p className="text-xs text-muted-foreground">Historical volatility & drawdown evolution</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />
              <span className="text-[10px] text-muted-foreground">Vol: {peakVol.toFixed(1)}%</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-400" />
              <span className="text-[10px] text-muted-foreground">DD: {peakDD.toFixed(1)}%</span>
            </div>
          </div>
        </div>

        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="volGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00E5FF" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="ddGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF4D4D" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#FF4D4D" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
              <XAxis dataKey="date" tick={{ fill: "#64748B", fontSize: 9 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#64748B", fontSize: 9 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "#0B1120", border: "1px solid #1E293B", borderRadius: 8, fontSize: 12 }}
                itemStyle={{ color: "#F8FAFC" }}
              />
              <Area type="monotone" dataKey="volatility" stroke="#00E5FF" fill="url(#volGrad)" strokeWidth={2} name="Volatility %" />
              <Area type="monotone" dataKey="drawdown" stroke="#FF4D4D" fill="url(#ddGrad)" strokeWidth={2} name="Drawdown %" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="p-3 rounded-xl bg-deep border border-border/50 text-center">
            <span className="text-lg font-bold font-mono text-cyan-400">{peakVol.toFixed(1)}%</span>
            <p className="text-[10px] text-muted-foreground">Peak Volatility</p>
          </div>
          <div className="p-3 rounded-xl bg-deep border border-border/50 text-center">
            <span className="text-lg font-bold font-mono text-red-400">{peakDD.toFixed(1)}%</span>
            <p className="text-[10px] text-muted-foreground">Max Drawdown</p>
          </div>
          <div className="p-3 rounded-xl bg-deep border border-border/50 text-center">
            <span className="text-lg font-bold font-mono text-emerald-400">{chartData.length}</span>
            <p className="text-[10px] text-muted-foreground">Data Points</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
