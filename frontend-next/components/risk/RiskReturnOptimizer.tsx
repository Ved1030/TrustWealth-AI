"use client";

import { motion } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { TrendingUp, Shield } from "lucide-react";
import type { OptimizerData } from "@/types/risk";

interface Props {
  data: OptimizerData | null;
  loading: boolean;
}

export default function RiskReturnOptimizer({ data, loading }: Props) {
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
        <BarChart className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Optimizer data unavailable</p>
      </div>
    );
  }

  const sharpe = data.sharpe;
  const minVar = data.min_var;

  const chartData = [
    { name: "Optimized (Sharpe)", return: sharpe?.return ?? 0, volatility: sharpe?.volatility ?? 0 },
    { name: "Min Variance", return: minVar?.return ?? 0, volatility: minVar?.volatility ?? 0 },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.7 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-green-500/20 border border-emerald-500/20 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Risk vs Return Optimizer</h3>
            <p className="text-xs text-muted-foreground">Mean-variance efficiency frontier</p>
          </div>
        </div>

        {sharpe && minVar && (
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="p-3 rounded-xl bg-deep border border-border/50">
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Sharpe Optimal</span>
              <p className="text-lg font-bold font-mono text-emerald-400">{sharpe.sharpe?.toFixed(2) ?? "N/A"}</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[9px] text-muted-foreground">R: {sharpe.return}%</span>
                <span className="text-[9px] text-muted-foreground">σ: {sharpe.volatility}%</span>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-deep border border-border/50">
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Min Variance</span>
              <p className="text-lg font-bold font-mono text-cyan-400">{minVar.volatility}%</p>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[9px] text-muted-foreground">R: {minVar.return}%</span>
                <span className="text-[9px] text-muted-foreground">σ: {minVar.volatility}%</span>
              </div>
            </div>
          </div>
        )}

        <div className="h-40 mb-3">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
              <XAxis dataKey="name" tick={{ fill: "#64748B", fontSize: 9 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "#64748B", fontSize: 9 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ background: "#0B1120", border: "1px solid #1E293B", borderRadius: 8 }}
                itemStyle={{ color: "#F8FAFC" }}
              />
              <Bar dataKey="return" fill="#00E5FF" radius={[4, 4, 0, 0]} name="Return %" />
              <Bar dataKey="volatility" fill="#FF4D4D" radius={[4, 4, 0, 0]} name="Volatility %" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {sharpe?.weights && (
          <div className="space-y-1.5">
            <h4 className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">Optimal Allocation</h4>
            {Object.entries(sharpe.weights)
              .sort(([, a], [, b]) => b - a)
              .slice(0, 5)
              .map(([sym, w], i) => (
                <div key={i} className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-deep/50 border border-border/30">
                  <span className="text-xs text-foreground font-medium">{sym}</span>
                  <span className="text-xs font-mono font-bold text-cyan-400">{w}%</span>
                </div>
              ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
