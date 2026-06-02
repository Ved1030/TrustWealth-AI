"use client";

import { motion } from "framer-motion";
import { HeartHandshake, TrendingUp, AlertTriangle } from "lucide-react";
import type { SurvivalData } from "@/types/risk";

interface Props {
  data: SurvivalData | null;
  loading: boolean;
}

function SurvivalGauge({ value, label, icon: Icon }: { value: number; label: string; icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }> }) {
  const color = value > 70 ? "var(--emerald)" : value > 40 ? "var(--amber)" : "var(--red)";
  return (
    <div className="p-3 rounded-xl bg-deep border border-border/50">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <Icon className="w-3.5 h-3.5" style={{ color }} />
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</span>
        </div>
        <span className="text-lg font-bold font-mono" style={{ color }}>{value}%</span>
      </div>
      <div className="w-full h-2 rounded-full bg-deep overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color, boxShadow: `0 0 6px ${color}` }}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}

export default function SurvivalEngine({ data, loading }: Props) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-6 w-48 bg-deep rounded" />
          <div className="h-4 w-56 bg-deep rounded" />
          <div className="space-y-2 mt-4">
            {[...Array(4)].map((_, i) => <div key={i} className="h-14 bg-deep rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <HeartHandshake className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Survival data unavailable</p>
      </div>
    );
  }

  const overallSurvival = Math.round(
    (data.recession + data.crash + data.bear_market + data.liquidity_freeze) / 4
  );

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.45 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/20 flex items-center justify-center">
            <HeartHandshake className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Survival Probability Engine</h3>
            <p className="text-xs text-muted-foreground">Monte Carlo survival analysis</p>
          </div>
        </div>

        <div className="flex items-center justify-center p-4 mb-4 rounded-xl bg-deep border border-border/50">
          <div className="text-center">
            <span className={`text-4xl font-bold font-mono ${overallSurvival > 70 ? "text-emerald-400" : overallSurvival > 40 ? "text-amber-400" : "text-red-400"}`}>
              {overallSurvival}%
            </span>
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Overall Survival Probability</p>
          </div>
        </div>

        <div className="space-y-2">
          <SurvivalGauge value={data.recession} label="Recession Survivability" icon={TrendingUp} />
          <SurvivalGauge value={data.crash} label="Crash Endurance" icon={AlertTriangle} />
          <SurvivalGauge value={data.bear_market} label="Bear Market Survival" icon={TrendingUp} />
          <SurvivalGauge value={data.liquidity_freeze} label="Recovery Strength" icon={HeartHandshake} />
        </div>
      </div>
    </motion.div>
  );
}
