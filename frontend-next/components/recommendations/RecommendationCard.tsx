"use client";

import { motion } from "framer-motion";
import {
  TrendingUp, TrendingDown, Brain, Sparkles, Activity,
  BarChart3, Plus, Eye, BookmarkPlus, ExternalLink,
} from "lucide-react";
import { clsx } from "clsx";
import AIReasoningPanel from "./AIReasoningPanel";
import type { SignalItem } from "@/services/recommendations";

interface RecommendationCardProps {
  item: SignalItem;
  index?: number;
  onAnalyze?: (symbol: string) => void;
  onCompare?: (symbol: string) => void;
  onWatchlist?: (symbol: string) => void;
  onTrackSignal?: (symbol: string) => void;
  onViewReport?: (symbol: string) => void;
}

const recConfig: Record<
  string,
  {
    label: string;
    icon: React.ElementType;
    color: string;
    bg: string;
    border: string;
  }
> = {
  "STRONG BUY": {
    label: "Strong Buy",
    icon: TrendingUp,
    color: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/30",
  },
  BUY: {
    label: "Buy",
    icon: TrendingUp,
    color: "text-success",
    bg: "bg-success/10",
    border: "border-success/30",
  },
  HOLD: {
    label: "Hold",
    icon: MinusIcon,
    color: "text-warning",
    bg: "bg-warning/10",
    border: "border-warning/30",
  },
  SELL: {
    label: "Sell",
    icon: TrendingDown,
    color: "text-danger",
    bg: "bg-danger/10",
    border: "border-danger/30",
  },
};

function MinusIcon({ size, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size || 24}
      height={size || 24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function Sparkline({
  width = 60,
  height = 20,
  data,
  color,
}: {
  width?: number;
  height?: number;
  data: number[];
  color: string;
}) {
  if (!data.length) return null;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const pts = data
    .map((v, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((v - min) / range) * (height - 2) - 1;
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <svg width={width} height={height} className="shrink-0">
      <polyline
        points={pts}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function generateSparkData(seed: number): number[] {
  let v = 50;
  return Array.from({ length: 15 }, (_, i) => {
    v += (seed * (i + 1) * 3 - 1.5) * (Math.sin(i * 0.8) * 0.5 + 0.5);
    return Math.max(10, Math.min(90, v));
  });
}

export default function RecommendationCard({
  item,
  index = 0,
  onAnalyze,
  onCompare,
  onWatchlist,
  onTrackSignal,
  onViewReport,
}: RecommendationCardProps) {
  const config = recConfig[item.recommendation] || recConfig.HOLD;
  const RecIcon = config.icon;
  const isPositive = item.price_change_percent >= 0;
  const sparkData = generateSparkData(
    item.symbol.split("").reduce((a, c) => a + c.charCodeAt(0), 0) / 1000
  );
  const sparkColor = config.color === "text-emerald-400"
    ? "#34d399"
    : config.color === "text-success"
      ? "var(--success)"
      : config.color === "text-danger"
        ? "var(--danger)"
        : "var(--warning)";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.03, duration: 0.35 }}
      className="group rounded-xl bg-card border border-border hover:border-border/80 transition-all hover:shadow-lg hover:shadow-black/20"
    >
      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/10 flex items-center justify-center text-[11px] font-bold text-primary shrink-0">
              {item.symbol.charAt(0)}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h3 className="text-sm font-bold text-foreground truncate">
                  {item.company_name}
                </h3>
                <span className="text-[10px] font-semibold text-muted-foreground">
                  {item.symbol}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-[10px] font-medium text-muted-foreground">
                  {item.sector}
                </span>
                <span
                  className={clsx(
                    "text-[9px] font-semibold uppercase tracking-wider px-1 py-0.5 rounded",
                    item.exchange === "NSE"
                      ? "bg-primary/10 text-primary"
                      : item.exchange === "US"
                        ? "bg-success/10 text-success"
                        : "bg-white/5 text-muted-foreground"
                  )}
                >
                  {item.exchange}
                </span>
              </div>
            </div>
          </div>

          <div
            className={clsx(
              "flex flex-col items-center px-3 py-1.5 rounded-xl border",
              config.bg,
              config.border
            )}
          >
            <RecIcon size={16} className={config.color} />
            <span className={clsx("text-[11px] font-bold mt-0.5", config.color)}>
              {config.label}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div>
              <span className="text-lg font-bold text-foreground">
                ₹{item.current_price}
              </span>
              <div className="flex items-center gap-1">
                <span
                  className={clsx(
                    "text-[11px] font-semibold",
                    isPositive ? "text-success" : "text-danger"
                  )}
                >
                  {isPositive ? "+" : ""}
                  {item.price_change_percent}%
                </span>
                <TrendingUp
                  size={10}
                  className={clsx(
                    isPositive ? "text-success" : "text-danger rotate-180"
                  )}
                />
              </div>
            </div>
            <div className="h-8 w-px bg-border/50" />
            <div className="text-[11px] text-muted-foreground">
              <span className="block">Target</span>
              <span className="font-semibold text-foreground">
                ₹{item.target_price}
              </span>
            </div>
          </div>

          <Sparkline data={sparkData} color={sparkColor} />
        </div>

        <div className="pt-2 border-t border-border/50">
          <AIReasoningPanel reasoning={item.ai_reasoning} signals={item.signals} />
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50">
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Brain size={11} className="text-primary" />
              <span className="text-[11px] font-bold text-foreground">
                {item.confidence}%
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-success">+{item.upside_potential}%</span>
              <span className="text-[10px] text-muted">/</span>
              <span className="text-[10px] text-danger">{item.downside_risk}%</span>
            </div>
            <span
              className={clsx(
                "text-[9px] font-medium px-1.5 py-0.5 rounded-full",
                item.risk_level === "Low"
                  ? "bg-success/10 text-success"
                  : item.risk_level === "Medium"
                    ? "bg-warning/10 text-warning"
                    : "bg-danger/10 text-danger"
              )}
            >
              {item.risk_level} Risk
            </span>
            <span className="text-[10px] text-muted-foreground">
              {item.time_horizon}
            </span>
          </div>
        </div>

        <div className="relative h-1.5 bg-border/30 rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${item.confidence}%` }}
            transition={{ duration: 0.8, ease: "easeOut", delay: index * 0.04 }}
            className={clsx(
              "h-full rounded-full",
              item.recommendation === "STRONG BUY" && "bg-emerald-400",
              item.recommendation === "BUY" && "bg-success",
              item.recommendation === "HOLD" && "bg-warning",
              item.recommendation === "SELL" && "bg-danger"
            )}
          />
        </div>

        <div className="flex items-center gap-1.5 pt-1">
          {onAnalyze && (
            <button
              onClick={() => onAnalyze(item.symbol)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary/10 border border-primary/20 text-[10px] font-semibold text-primary hover:bg-primary/20 transition-all"
            >
              <Eye size={11} />
              Analyze
            </button>
          )}
          {onCompare && (
            <button
              onClick={() => onCompare(item.symbol)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 border border-border text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-all"
            >
              <BarChart3 size={11} />
              Compare
            </button>
          )}
          {onWatchlist && (
            <button
              onClick={() => onWatchlist(item.symbol)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 border border-border text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-all"
            >
              <BookmarkPlus size={11} />
              Watchlist
            </button>
          )}
          {onTrackSignal && (
            <button
              onClick={() => onTrackSignal(item.symbol)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 border border-border text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-all"
            >
              <Activity size={11} />
              Track
            </button>
          )}
          {onViewReport && (
            <button
              onClick={() => onViewReport(item.symbol)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/5 border border-border text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-all"
            >
              <ExternalLink size={11} />
              Report
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
