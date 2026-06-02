"use client";

import { motion } from "framer-motion";
import {
  Brain, TrendingUp, TrendingDown, Activity, Zap, Shield,
  Target, BarChart3, Gauge,
} from "lucide-react";
import { clsx } from "clsx";
import type { SignalItem } from "@/services/recommendations";

interface ComparisonMetricsProps {
  dataA: SignalItem;
  dataB: SignalItem;
  symbolA: string;
  symbolB: string;
}

interface MetricDef {
  label: string;
  key: string;
  icon: React.ElementType;
  higherBetter: boolean;
  getVal: (item: SignalItem) => number;
  format?: string;
}

function MetricBar({ value, maxVal, isWinner }: { value: number; maxVal: number; isWinner: boolean }) {
  const pct = maxVal > 0 ? (value / maxVal) * 100 : 0;
  return (
    <div className="h-1.5 bg-border/30 rounded-full overflow-hidden flex-1">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.7, ease: "easeOut" }}
        className={clsx(
          "h-full rounded-full",
          isWinner ? "bg-gradient-to-r from-primary/80 to-primary" : "bg-border/60"
        )}
        style={isWinner ? { boxShadow: "0 0 8px var(--glow-primary)" } : undefined}
      />
    </div>
  );
}

const METRICS: MetricDef[] = [
  { label: "Recommendation", key: "rec", icon: Gauge, higherBetter: true, getVal: (item) => {
    switch (item.recommendation) {
      case "STRONG BUY": return 95;
      case "BUY": return 75;
      case "HOLD": return 50;
      case "SELL": return 20;
      default: return 50;
    }
  }},
  { label: "AI Confidence", key: "confidence", icon: Brain, higherBetter: true, getVal: (item) => item.confidence },
  { label: "AI Score", key: "ai_score", icon: BarChart3, higherBetter: true, getVal: (item) => item.ai_score },
  { label: "Upside", key: "upside", icon: TrendingUp, higherBetter: true, getVal: (item) => Math.round(item.upside_potential), format: "pct" },
  { label: "Downside Risk", key: "downside", icon: TrendingDown, higherBetter: false, getVal: (item) => Math.round(item.downside_risk * 100) / 100, format: "pct" },
  { label: "Sentiment", key: "sentiment", icon: Activity, higherBetter: true, getVal: (item) => item.sentiment === "Bullish" ? 85 : item.sentiment === "Neutral" ? 50 : 20 },
  { label: "Momentum", key: "momentum", icon: Zap, higherBetter: true, getVal: (item) => {
    const base = item.price_change_percent;
    const recBonus = item.recommendation === "STRONG BUY" ? 30 : item.recommendation === "BUY" ? 15 : item.recommendation === "HOLD" ? 0 : -20;
    return Math.round(Math.min(100, Math.max(0, base * 5 + 50 + recBonus)));
  }},
  { label: "Technical Strength", key: "tech", icon: Shield, higherBetter: true, getVal: (item) => {
    return Math.round(Math.min(100, Math.max(0, 100 - item.downside_risk * 2.5 + (item.risk_level === "Low" ? 20 : item.risk_level === "Medium" ? 0 : -20))));
  }},
  { label: "Volatility", key: "vol", icon: Activity, higherBetter: false, getVal: (item) => {
    return Math.round(Math.min(100, Math.abs(item.price_change_percent) * 8));
  }},
  { label: "Target Price", key: "target", icon: Target, higherBetter: true, getVal: (item) => item.target_price, format: "price" },
];

function getDisplayValue(d: MetricDef, item: SignalItem): string {
  const val = d.getVal(item);
  if (d.format === "pct") return `${val}%`;
  if (d.format === "price") return `₹${val}`;
  return String(val);
}

export default function ComparisonMetrics({
  dataA,
  dataB,
  symbolA,
  symbolB,
}: ComparisonMetricsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.15, ease: "easeOut" }}
      className="rounded-xl bg-card border border-border overflow-hidden"
    >
      <div className="px-4 pt-3.5 pb-3 border-b border-border/50">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
            <BarChart3 size={14} className="text-primary" />
          </div>
          <div>
            <span className="text-sm font-bold text-foreground">Detailed Comparison</span>
            <span className="block text-[10px] text-muted-foreground mt-0.5">
              Side-by-side metric analysis
            </span>
          </div>
        </div>
      </div>

      <div className="p-3 space-y-1">
        <div className="flex items-center justify-between px-2 py-1.5 text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">
          <span className="w-14 text-center">{symbolA}</span>
          <span className="text-center">Metric</span>
          <span className="w-14 text-center">{symbolB}</span>
        </div>

        {METRICS.map((metric, idx) => {
          const Icon = metric.icon;
          const valA = metric.getVal(dataA);
          const valB = metric.getVal(dataB);
          const aIsBetter = metric.higherBetter ? valA > valB : valA < valB;
          const bIsBetter = metric.higherBetter ? valB > valA : valB < valA;
          const tie = valA === valB;
          const maxVal = Math.max(valA, valB);

          return (
            <motion.div
              key={metric.key}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.03 }}
              className={clsx(
                "grid grid-cols-[auto_1fr_auto_1fr_auto] items-center gap-1.5 px-2 py-2 rounded-lg transition-all",
                "hover:bg-white/[0.03]"
              )}
            >
              <span className={clsx(
                "text-[11px] font-bold w-14 text-right tabular-nums",
                tie ? "text-foreground" : aIsBetter ? "text-primary" : "text-muted-foreground"
              )}>
                {getDisplayValue(metric, dataA)}
              </span>

              <div className="flex-1">
                <MetricBar value={valA} maxVal={maxVal} isWinner={aIsBetter && !tie} />
              </div>

              <div className="flex items-center gap-1.5 w-16 justify-center">
                <Icon size={10} className="text-muted-foreground shrink-0" />
                <span className="text-[9px] font-medium text-muted-foreground truncate">{metric.label}</span>
              </div>

              <div className="flex-1">
                <MetricBar value={valB} maxVal={maxVal} isWinner={bIsBetter && !tie} />
              </div>

              <span className={clsx(
                "text-[11px] font-bold w-14 tabular-nums",
                tie ? "text-foreground" : bIsBetter ? "text-success" : "text-muted-foreground"
              )}>
                {getDisplayValue(metric, dataB)}
              </span>
            </motion.div>
          );
        })}
      </div>

      <div className="px-4 py-2.5 border-t border-border/30 flex items-center justify-between text-[10px] text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-primary shadow-[0_0_4px_var(--primary)]" />
          {symbolA}
        </div>
        <span className="text-[8px] uppercase tracking-widest">Winner highlighted</span>
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-success shadow-[0_0_4px_var(--success)]" />
          {symbolB}
        </div>
      </div>
    </motion.div>
  );
}
