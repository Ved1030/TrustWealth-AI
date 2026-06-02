"use client";

import { motion } from "framer-motion";
import { AlertTriangle, TrendingDown } from "lucide-react";
import type { BlackSwanData } from "@/types/risk";

interface Props {
  data: BlackSwanData | null;
  loading: boolean;
}

export default function BlackSwanMonitor({ data, loading }: Props) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-6 w-48 bg-deep rounded" />
          <div className="h-4 w-56 bg-deep rounded" />
          <div className="grid grid-cols-2 gap-3 mt-4">
            {[...Array(4)].map((_, i) => <div key={i} className="h-20 bg-deep rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <AlertTriangle className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Black swan data unavailable</p>
      </div>
    );
  }

  const metrics = [
    { label: "Tail Risk Probability", value: data.tail_risk, unit: "%", color: data.tail_risk > 15 ? "var(--red)" : data.tail_risk > 5 ? "var(--amber)" : "var(--emerald)" },
    { label: "Max Loss (1Y)", value: data.max_loss_1y, unit: "%", color: data.max_loss_1y > 30 ? "var(--red)" : data.max_loss_1y > 15 ? "var(--amber)" : "var(--emerald)" },
    { label: "Extreme Event Prob.", value: data.extreme_probability, unit: "%", color: data.extreme_probability > 5 ? "var(--red)" : "var(--amber)" },
    { label: "1% Threshold Loss", value: data.threshold_1pct, unit: "%", color: data.threshold_1pct > 20 ? "var(--red)" : data.threshold_1pct > 10 ? "var(--amber)" : "var(--emerald)" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-red-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500/20 to-purple-500/20 border border-red-500/20 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5 text-red-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Black Swan Monitor</h3>
            <p className="text-xs text-muted-foreground">Extreme event & tail risk surveillance</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {metrics.map((m, i) => (
            <div key={i} className="p-3 rounded-xl bg-deep border border-border/50">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-muted-foreground uppercase tracking-wider">{m.label}</span>
                <TrendingDown className="w-3 h-3" style={{ color: m.color }} />
              </div>
              <span className="text-2xl font-bold font-mono" style={{ color: m.color }}>
                {m.value}{m.unit}
              </span>
              <div className="w-full h-1 rounded-full bg-deep mt-2 overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: m.color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(100, m.value * 3)}%` }}
                  transition={{ duration: 1, delay: i * 0.1, ease: "easeOut" }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
