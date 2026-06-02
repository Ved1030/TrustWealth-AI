"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus, Shield, Zap, Brain, Target, Sparkles } from "lucide-react";

interface RecommendationOverviewProps {
  stats: {
    strongBuy: number;
    buy: number;
    hold: number;
    sell: number;
    total: number;
    marketMood: string;
    overallConfidence: number;
    portfolioMatch: number;
  };
  loading?: boolean;
  hasData?: boolean;
}

export default function RecommendationOverview({
  stats,
  loading,
  hasData,
}: RecommendationOverviewProps) {
  const showSkeleton = loading && !hasData;

  if (showSkeleton) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-20 rounded-xl bg-card border border-border/50 animate-pulse"
          />
        ))}
      </div>
    );
  }

  const moodColor =
    stats.marketMood === "Bullish"
      ? "text-success"
      : stats.marketMood === "Bearish"
        ? "text-danger"
        : "text-warning";

  const moodBg =
    stats.marketMood === "Bullish"
      ? "bg-success/10"
      : stats.marketMood === "Bearish"
        ? "bg-danger/10"
        : "bg-warning/10";

  const moodBorder =
    stats.marketMood === "Bullish"
      ? "border-success/20"
      : stats.marketMood === "Bearish"
        ? "border-danger/20"
        : "border-warning/20";

  const cards = [
    {
      label: "Total Opportunities",
      value: stats.total,
      color: "text-primary",
      bg: "bg-primary/10",
      border: "border-primary/20",
      icon: Target,
    },
    {
      label: "Strong Buy",
      value: stats.strongBuy,
      color: "text-emerald-400",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/20",
      icon: TrendingUp,
    },
    {
      label: "Buy",
      value: stats.buy,
      color: "text-success",
      bg: "bg-success/10",
      border: "border-success/20",
      icon: TrendingUp,
    },
    {
      label: "Hold",
      value: stats.hold,
      color: "text-warning",
      bg: "bg-warning/10",
      border: "border-warning/20",
      icon: Minus,
    },
    {
      label: "Avg Confidence",
      value: `${stats.overallConfidence}%`,
      color: "text-primary",
      bg: "bg-primary/10",
      border: "border-primary/20",
      icon: Brain,
    },
    {
      label: "Portfolio Match",
      value: `${stats.portfolioMatch}%`,
      color: moodColor,
      bg: moodBg,
      border: moodBorder,
      icon: Sparkles,
    },
  ];

  return (
    <div className="relative">
      {loading && hasData && (
        <div className="absolute inset-0 z-10 bg-card/40 backdrop-blur-[1px] rounded-xl flex items-center justify-center">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-card border border-border/50 shadow-lg">
            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span className="text-[10px] font-semibold text-muted-foreground">Refreshing...</span>
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {cards.map((card, i) => {
          const Icon = card.icon;
          return (
            <motion.div
              key={`${card.label}-${i}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04, duration: 0.3 }}
              className={`rounded-xl ${card.bg} ${card.border} border p-3 flex items-center gap-3 ${loading && hasData ? "opacity-60" : ""}`}
            >
              <div className={`w-9 h-9 rounded-lg ${card.bg} flex items-center justify-center shrink-0`}>
                <Icon size={16} className={card.color} />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                  {card.label}
                </p>
                <p className={`text-lg font-bold ${card.color} leading-tight`}>
                  {card.value}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
