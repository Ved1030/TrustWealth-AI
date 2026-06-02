"use client";

import { motion } from "framer-motion";
import { Zap, TrendingUp, TrendingDown, Eye, Activity, Flame } from "lucide-react";
import { clsx } from "clsx";
import type { SignalItem } from "@/services/recommendations";
import MiniSparkline from "./MiniSparkline";

interface AggressiveGrowthGridProps {
  items: SignalItem[];
  loading?: boolean;
  onAnalyze?: (symbol: string) => void;
}

export default function AggressiveGrowthGrid({
  items,
  loading,
  onAnalyze,
}: AggressiveGrowthGridProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-44 rounded-xl bg-card border border-border/50 animate-pulse" />
        ))}
      </div>
    );
  }

  if (!items.length) {
    return (
      <div className="rounded-xl bg-card border border-dashed border-border/50 p-6 text-center">
        <Flame size={24} className="text-muted mx-auto mb-2" />
        <p className="text-xs font-semibold text-muted-foreground">No aggressive growth picks right now</p>
        <p className="text-[10px] text-muted mt-1">Check back when market volatility increases</p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Flame size={14} className="text-warning" />
        <span className="text-sm font-bold text-foreground">Aggressive Growth</span>
        <span className="text-[10px] font-semibold text-muted-foreground bg-warning/10 text-warning px-2 py-0.5 rounded-full">
          HIGH RISK · HIGH REWARD
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {items.map((item, i) => {
          const isPositive = item.price_change_percent >= 0;
          return (
            <motion.div
              key={`${item.symbol}-${i}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="group relative rounded-xl bg-gradient-to-br from-card via-card to-warning/[0.03] border border-warning/20 hover:border-warning/40 transition-all overflow-hidden"
            >
              <div className="absolute top-0 right-0 w-24 h-24 bg-warning/5 rounded-full blur-2xl -translate-y-8 translate-x-8" />

              <div className="p-3 space-y-2 relative">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-warning/20 to-warning/5 border border-warning/20 flex items-center justify-center text-[10px] font-bold text-warning">
                      {item.symbol.charAt(0)}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-foreground">{item.symbol}</span>
                        <Zap size={10} className="text-warning" />
                      </div>
                      <span className="text-[9px] text-muted-foreground">{item.company_name}</span>
                    </div>
                  </div>
                  <MiniSparkline color="var(--warning)" />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-bold text-foreground">₹{item.current_price}</span>
                    <div className="flex items-center gap-1">
                      <span className={clsx("text-[10px] font-semibold", isPositive ? "text-success" : "text-danger")}>
                        {isPositive ? "+" : ""}{item.price_change_percent}%
                      </span>
                      {isPositive ? <TrendingUp size={9} className="text-success" /> : <TrendingDown size={9} className="text-danger" />}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-warning">{item.confidence}%</span>
                    <span className="block text-[10px] text-success font-semibold">+{item.upside_potential}%</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[9px]">
                  <span className="px-1.5 py-0.5 rounded-full bg-danger/10 text-danger font-medium">{item.risk_level} Risk</span>
                  <span className="text-muted-foreground">{item.time_horizon}</span>
                  <span className="ml-auto text-[10px] text-success font-bold">Target ₹{item.target_price}</span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {item.signals.slice(0, 3).map((s) => (
                    <span key={s} className="text-[8px] font-medium text-warning bg-warning/5 px-1.5 py-0.5 rounded-full border border-warning/10">
                      {s}
                    </span>
                  ))}
                </div>

                <div className="relative h-1 bg-border/30 rounded-full overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${item.confidence}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="h-full rounded-full bg-gradient-to-r from-warning to-warning/60"
                  />
                </div>

                {onAnalyze && (
                  <button
                    onClick={() => onAnalyze(item.symbol)}
                    className="w-full flex items-center justify-center gap-1 py-1.5 rounded-lg bg-warning/10 border border-warning/20 text-[10px] font-semibold text-warning hover:bg-warning/20 transition-all opacity-0 group-hover:opacity-100"
                  >
                    <Activity size={11} />
                    Analyze Momentum
                  </button>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
