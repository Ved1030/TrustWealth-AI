"use client";

import { motion } from "framer-motion";
import { Activity, AlertTriangle, TrendingDown, Gauge } from "lucide-react";
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from "recharts";
import type { TimelinePoint } from "@/types/risk";

interface Props {
  data: TimelinePoint[] | null;
  loading: boolean;
}

export default function SystemicRiskMonitor({ data, loading }: Props) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-6 w-52 bg-deep rounded" />
          <div className="h-4 w-64 bg-deep rounded" />
          <div className="h-48 bg-deep rounded-xl mt-4" />
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <Activity className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Insufficient data for risk timeline</p>
      </div>
    );
  }

  const currentVol = data[data.length - 1]?.volatility ?? 0;
  const avgVol = data.reduce((s, p) => s + p.volatility, 0) / data.length;
  const volTrend = currentVol > avgVol ? "rising" : "stable";

  const currentDd = data[data.length - 1]?.drawdown ?? 0;
  const maxDd = Math.max(...data.map((p) => p.drawdown));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.35 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/20 flex items-center justify-center">
              <Activity className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Systemic Risk Monitor</h3>
              <p className="text-xs text-muted-foreground">30-day rolling portfolio volatility & drawdown</p>
            </div>
          </div>
          <div className={`px-2.5 py-1 rounded-lg border ${
            volTrend === "rising" ? "bg-amber-500/10 border-amber-500/20 text-amber-400" : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
          }`}>
            <span className="text-[10px] font-bold uppercase tracking-wider">
              {volTrend === "rising" ? "VOLATILITY RISING" : "STABLE"}
            </span>
          </div>
        </div>

        <div className="h-52">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id="volGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FF4D4D" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#FF4D4D" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="ddGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#00E5FF" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#00E5FF" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
              <XAxis
                dataKey="date"
                tick={{ fill: "#64748B", fontSize: 10 }}
                tickFormatter={(v) => {
                  const d = new Date(v);
                  return `${d.getDate()}/${d.getMonth() + 1}`;
                }}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                yAxisId="vol"
                orientation="left"
                tick={{ fill: "#64748B", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}%`}
                domain={[0, "dataMax + 10"]}
              />
              <YAxis
                yAxisId="dd"
                orientation="right"
                tick={{ fill: "#64748B", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${v}%`}
                domain={[0, "dataMax + 5"]}
                reversed
              />
              <Tooltip
                contentStyle={{ background: "#0B1120", border: "1px solid #1E293B", borderRadius: 8, fontSize: 12 }}
                itemStyle={{ color: "#F8FAFC" }}
                labelFormatter={(v) => new Date(v).toLocaleDateString()}
              />
              <Area
                yAxisId="vol"
                type="monotone"
                dataKey="volatility"
                stroke="#FF4D4D"
                strokeWidth={2}
                fill="url(#volGradient)"
                dot={false}
                name="Volatility"
              />
              <Area
                yAxisId="dd"
                type="monotone"
                dataKey="drawdown"
                stroke="#00E5FF"
                strokeWidth={2}
                fill="url(#ddGradient)"
                dot={false}
                name="Drawdown"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-4">
          <div className="flex flex-col items-center p-3 rounded-xl bg-deep border border-border/50">
            <span className={`text-lg font-bold font-mono ${currentVol > 25 ? "text-red-400" : currentVol > 15 ? "text-amber-400" : "text-emerald-400"}`}>
              {currentVol}%
            </span>
            <span className="text-[10px] text-muted-foreground mt-1">Current Volatility</span>
          </div>
          <div className="flex flex-col items-center p-3 rounded-xl bg-deep border border-border/50">
            <span className="text-lg font-bold font-mono text-cyan-400">{maxDd}%</span>
            <span className="text-[10px] text-muted-foreground mt-1">Peak Drawdown</span>
          </div>
          <div className="flex flex-col items-center p-3 rounded-xl bg-deep border border-border/50">
            <span className={`text-lg font-bold font-mono ${currentDd > 15 ? "text-red-400" : "text-amber-400"}`}>
              {currentDd}%
            </span>
            <span className="text-[10px] text-muted-foreground mt-1">Current Drawdown</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
