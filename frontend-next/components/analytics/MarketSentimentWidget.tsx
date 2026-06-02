"use client";

import { motion } from "framer-motion";
import { clsx } from "clsx";
import { TrendingUp, TrendingDown, Minus, BarChart3 } from "lucide-react";

interface MarketSentimentWidgetProps {
  marketScore?: number;
  marketLabel?: string;
  symbolsAnalyzed?: number;
  loading?: boolean;
  className?: string;
}

function getColor(score: number): { text: string; bg: string; border: string; glow: string } {
  if (score >= 71) return { text: "text-success", bg: "bg-success/5", border: "border-success/20", glow: "0 0 30px rgba(0,255,156,0.12)" };
  if (score >= 56) return { text: "text-success", bg: "bg-success/5", border: "border-success/20", glow: "0 0 20px rgba(0,255,156,0.06)" };
  if (score >= 46) return { text: "text-warning", bg: "bg-warning/5", border: "border-warning/20", glow: "0 0 20px rgba(255,200,87,0.06)" };
  if (score >= 31) return { text: "text-warning", bg: "bg-warning/5", border: "border-warning/20", glow: "0 0 20px rgba(255,200,87,0.06)" };
  return { text: "text-danger", bg: "bg-danger/5", border: "border-danger/20", glow: "0 0 30px rgba(255,77,77,0.12)" };
}

function getIcon(label: string) {
  const upper = label?.toUpperCase() || "";
  if (upper.includes("BULL")) return TrendingUp;
  if (upper.includes("BEAR")) return TrendingDown;
  return Minus;
}

export function MarketSentimentWidget({
  marketScore = 50,
  marketLabel = "Neutral",
  symbolsAnalyzed = 0,
  loading = false,
  className,
}: MarketSentimentWidgetProps) {
  if (loading) {
    return (
      <div className={clsx("rounded-2xl border border-border bg-card/40 p-5", className)}>
        <div className="space-y-3">
          <div className="h-4 w-36 bg-border rounded animate-pulse" />
          <div className="h-10 w-full bg-border rounded animate-pulse" />
        </div>
      </div>
    );
  }

  const colors = getColor(marketScore);
  const Icon = getIcon(marketLabel);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className={clsx(
        "relative overflow-hidden rounded-2xl border bg-card/40 p-5",
        colors.border,
        className
      )}
      style={{ boxShadow: colors.glow }}
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <BarChart3 size={14} className="text-muted" />
          <span className="text-xs font-semibold text-muted uppercase tracking-wider">
            Market Sentiment
          </span>
        </div>
        {symbolsAnalyzed > 0 && (
          <span className="text-[10px] text-muted font-mono">
            {symbolsAnalyzed} symbols
          </span>
        )}
      </div>

      <div className="flex items-center gap-3">
        <Icon size={20} className={colors.text} />
        <div className="flex-1">
          <div className="flex items-center justify-between mb-1">
            <span className={clsx("text-lg font-bold", colors.text)}>
              {marketScore}
            </span>
            <span className={clsx("text-xs font-semibold", colors.text)}>
              {marketLabel}
            </span>
          </div>
          <div className="h-2 bg-border rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${marketScore}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className={clsx("h-full rounded-full", colors.bg.replace("/5", ""))}
              style={{ backgroundColor: `var(${marketScore >= 56 ? "--success" : marketScore >= 46 ? "--warning" : "--danger"})` }}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
