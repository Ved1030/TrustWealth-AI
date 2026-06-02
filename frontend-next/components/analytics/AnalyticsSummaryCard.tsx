"use client";

import { motion } from "framer-motion";
import { clsx } from "clsx";
import {
  Shield, TrendingDown, Activity, BrainCircuit, BarChart3,
} from "lucide-react";

interface AnalyticsSummaryCardProps {
  symbol?: string;
  trustScore?: number;
  riskScore?: number;
  crashProbability?: number;
  healthScore?: number;
  marketRegime?: string;
  loading?: boolean;
  className?: string;
}

function regimeStyle(regime: string) {
  const r = (regime || "").toUpperCase();
  if (r === "BULL") return { color: "var(--success)", label: "Bullish", bg: "bg-success/5", border: "border-success/20" };
  if (r === "BEAR") return { color: "var(--danger)", label: "Bearish", bg: "bg-danger/5", border: "border-danger/20" };
  if (r === "CRASH") return { color: "var(--danger)", label: "Crash Risk", bg: "bg-danger/5", border: "border-danger/20" };
  return { color: "var(--warning)", label: "Sideways", bg: "bg-warning/5", border: "border-warning/20" };
}

export function AnalyticsSummaryCard({
  symbol = "RELIANCE",
  trustScore = 72,
  riskScore = 35,
  crashProbability = 25,
  healthScore = 75,
  marketRegime = "SIDEWAYS",
  loading = false,
  className,
}: AnalyticsSummaryCardProps) {
  if (loading) {
    return (
      <div className={clsx("rounded-2xl border border-border bg-card/40 p-5", className)}>
        <div className="space-y-3">
          <div className="h-4 w-36 bg-border rounded animate-pulse" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-10 bg-border/30 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const regime = regimeStyle(marketRegime);
  const items = [
    { label: "Trust Score", value: `${trustScore}%`, color: trustScore >= 60 ? "var(--primary)" : "var(--warning)", icon: Shield },
    { label: "Risk Score", value: `${riskScore}/100`, color: riskScore <= 40 ? "var(--success)" : riskScore <= 70 ? "var(--warning)" : "var(--danger)", icon: BarChart3 },
    { label: "Crash Prob.", value: `${crashProbability}%`, color: crashProbability <= 30 ? "var(--success)" : "var(--danger)", icon: TrendingDown },
    { label: "Health Score", value: `${healthScore}/100`, color: healthScore >= 60 ? "var(--success)" : "var(--danger)", icon: Activity },
  ];

  return (
    <motion.div
      key={symbol}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={clsx(
        "rounded-2xl border border-border bg-card/40 overflow-hidden",
        className
      )}
    >
      <div className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <BrainCircuit size={14} className="text-primary" />
            <span className="text-xs font-semibold text-muted uppercase tracking-wider">
              Analytics Summary
            </span>
            <span className="text-[10px] font-mono text-muted">{symbol}</span>
          </div>
          <div className={clsx("flex items-center gap-1.5 px-2 py-1 rounded-lg border", regime.bg, regime.border)}>
            <div
              className="w-1.5 h-1.5 rounded-full animate-pulse"
              style={{ backgroundColor: regime.color, boxShadow: `0 0 6px ${regime.color}` }}
            />
            <span className="text-[10px] font-bold" style={{ color: regime.color }}>
              {regime.label}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          {items.map((item, i) => (
            <div
              key={`${item.label}-${i}`}
              className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.02] border border-border/50"
            >
              <div className="flex items-center gap-2">
                <item.icon size={12} className="text-muted" />
                <span className="text-xs text-muted-foreground">{item.label}</span>
              </div>
              <span
                className="text-xs font-bold font-mono"
                style={{ color: item.color }}
              >
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
