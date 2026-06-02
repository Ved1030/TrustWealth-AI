"use client";

import { motion } from "framer-motion";
import { clsx } from "clsx";
import { TrendingUp, TrendingDown, Minus, Target, Clock, DollarSign, PieChart, Shield, AlertTriangle } from "lucide-react";
import type { ScoreBreakdown } from "@/types/goals-enhanced";

interface Props {
  breakdown: ScoreBreakdown;
}

function ScoreBar({ item: { score, label, contribution }, delay }: { item: ScoreBreakdown[keyof ScoreBreakdown]; delay: number }) {
  const Icon = contribution === "positive" ? TrendingUp : contribution === "negative" ? AlertTriangle : Minus;
  const barColor = contribution === "positive" ? "bg-success" : contribution === "negative" ? "bg-danger" : "bg-warning";
  const textColor = contribution === "positive" ? "text-success" : contribution === "negative" ? "text-danger" : "text-warning";
  const bgColor = contribution === "positive" ? "bg-success/5 border-success/20" : contribution === "negative" ? "bg-danger/5 border-danger/20" : "bg-warning/5 border-warning/20";

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay }}
      className={clsx("p-3 rounded-xl border", bgColor)}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5">
          <Icon size={12} className={textColor} />
          <span className="text-xs font-semibold text-foreground">{label}</span>
        </div>
        <span className={clsx("text-sm font-bold font-mono", textColor)}>{Math.round(score)}%</span>
      </div>
      <div className="h-1.5 bg-border rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${Math.min(score, 100)}%` }}
          transition={{ duration: 0.8, delay: delay + 0.2, ease: "easeOut" }}
          className={clsx("h-full rounded-full", barColor)}
        />
      </div>
    </motion.div>
  );
}

export function ScoreBreakdownPanel({ breakdown }: Props) {
  const items = [
    { key: "savings_rate" as const, icon: DollarSign },
    { key: "time_horizon" as const, icon: Clock },
    { key: "inflation_impact" as const, icon: TrendingUp },
    { key: "diversification" as const, icon: PieChart },
    { key: "risk_alignment" as const, icon: Shield },
    { key: "investment_gap" as const, icon: Target },
  ];

  const positive = Object.values(breakdown).filter(i => i.contribution === "positive").length;
  const negative = Object.values(breakdown).filter(i => i.contribution === "negative").length;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <TrendingUp size={12} className="text-success" />
          <span>{positive} Positive</span>
        </span>
        <span className="flex items-center gap-1">
          <AlertTriangle size={12} className="text-danger" />
          <span>{negative} Negative</span>
        </span>
        <span className="flex items-center gap-1">
          <Minus size={12} className="text-warning" />
          <span>{6 - positive - negative} Neutral</span>
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {items.map(({ key, icon: Icon }, i) => {
          const item = breakdown[key];
          const isPos = item.contribution === "positive";
          const isNeg = item.contribution === "negative";
          const order = isNeg ? 0 : isPos ? 2 : 1;
          return (
            <motion.div
              key={key}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className={clsx(
                "p-3 rounded-xl border",
                isPos ? "bg-success/5 border-success/20" :
                isNeg ? "bg-danger/5 border-danger/20" :
                "bg-warning/5 border-warning/20"
              )}
            >
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-1.5">
                  <Icon size={12} className={isPos ? "text-success" : isNeg ? "text-danger" : "text-warning"} />
                  <span className="text-xs font-semibold text-foreground">{item.label}</span>
                  <span className={clsx("text-[9px] font-bold px-1.5 py-0.5 rounded border",
                    isPos ? "text-success border-success/20 bg-success/10" :
                    isNeg ? "text-danger border-danger/20 bg-danger/10" :
                    "text-warning border-warning/20 bg-warning/10"
                  )}>
                    {isPos ? "Positive" : isNeg ? "Negative" : "Neutral"}
                  </span>
                </div>
                <span className={clsx("text-sm font-bold font-mono",
                  isPos ? "text-success" : isNeg ? "text-danger" : "text-warning"
                )}>
                  {Math.round(item.score)}%
                </span>
              </div>
              <div className="h-1.5 bg-border rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.min(item.score, 100)}%` }}
                  transition={{ duration: 0.8, delay: i * 0.06 + 0.2, ease: "easeOut" }}
                  className={clsx("h-full rounded-full", isPos ? "bg-success" : isNeg ? "bg-danger" : "bg-warning")}
                />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
