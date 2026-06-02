"use client";

import { motion } from "framer-motion";
import { clsx } from "clsx";
import {
  TrendingUp, TrendingDown, Minus, Newspaper, Clock,
} from "lucide-react";

interface SentimentCardProps {
  symbol?: string;
  score?: number;
  label?: string;
  confidence?: number;
  headlineCount?: number;
  loading?: boolean;
  className?: string;
}

function getSentimentColor(score: number): string {
  if (score >= 71) return "var(--success)";
  if (score >= 56) return "var(--success)";
  if (score >= 46) return "var(--warning)";
  if (score >= 31) return "var(--warning)";
  return "var(--danger)";
}

function getGlowStyle(score: number): string {
  if (score >= 71) return "0 0 30px rgba(0, 255, 156, 0.15)";
  if (score >= 56) return "0 0 20px rgba(0, 255, 156, 0.08)";
  if (score >= 46) return "0 0 20px rgba(255, 200, 87, 0.08)";
  if (score >= 31) return "0 0 20px rgba(255, 200, 87, 0.08)";
  return "0 0 30px rgba(255, 77, 77, 0.15)";
}

function getTrendIcon(label: string) {
  const upper = label?.toUpperCase() || "";
  if (upper.includes("BULL")) return TrendingUp;
  if (upper.includes("BEAR")) return TrendingDown;
  return Minus;
}

export function SentimentCard({
  symbol = "RELIANCE",
  score = 50,
  label = "Neutral",
  confidence = 50,
  headlineCount = 0,
  loading = false,
  className,
}: SentimentCardProps) {
  if (loading) {
    return (
      <div className={clsx("rounded-2xl border border-border bg-card/40 p-6", className)}>
        <div className="space-y-4">
          <div className="h-4 w-28 bg-border rounded animate-pulse" />
          <div className="h-20 w-20 bg-border rounded-full animate-pulse mx-auto" />
          <div className="h-3 w-24 bg-border rounded animate-pulse mx-auto" />
          <div className="h-2 w-full bg-border rounded animate-pulse" />
        </div>
      </div>
    );
  }

  const color = getSentimentColor(score);
  const TrendIcon = getTrendIcon(label);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={clsx(
        "relative overflow-hidden rounded-2xl border border-border/80 bg-card/40 p-6",
        "hover:border-border transition-all duration-300",
        className
      )}
      style={{ boxShadow: getGlowStyle(score) }}
    >
      <div
        className="absolute -top-20 -right-20 w-40 h-40 rounded-full blur-3xl pointer-events-none"
        style={{ backgroundColor: color, opacity: 0.06 }}
      />

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Newspaper size={14} className="text-muted" />
          <span className="text-xs font-semibold text-muted uppercase tracking-wider">
            {symbol}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock size={11} className="text-muted" />
          <span className="text-[10px] text-muted font-mono">
            {new Date().toLocaleTimeString()}
          </span>
        </div>
      </div>

      <div className="flex flex-col items-center py-3">
        <div className="relative mb-3">
          <svg width="88" height="88" className="transform -rotate-90">
            <circle
              cx="44" cy="44" r="38"
              fill="none"
              stroke="var(--border)"
              strokeWidth="5"
            />
            <motion.circle
              cx="44" cy="44" r="38"
              fill="none"
              stroke={color}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 38}`}
              initial={{ strokeDashoffset: 2 * Math.PI * 38 }}
              animate={{
                strokeDashoffset: 2 * Math.PI * 38 * (1 - score / 100),
              }}
              transition={{ duration: 1.2, ease: "easeOut" }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-2xl font-bold font-mono"
              style={{ color }}
            >
              {score}
            </motion.span>
          </div>
        </div>

        <div className="flex items-center gap-2 mb-1">
          <TrendIcon size={16} style={{ color }} />
          <span
            className="text-sm font-bold"
            style={{ color }}
          >
            {label}
          </span>
        </div>

        {headlineCount > 0 && (
          <span className="text-[11px] text-muted font-medium">
            Based on {headlineCount} headlines
          </span>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-border/50">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-[10px] text-muted font-semibold uppercase tracking-wider">
            Confidence
          </span>
          <span className="text-[10px] font-mono font-bold" style={{ color }}>
            {confidence}%
          </span>
        </div>
        <div className="h-1.5 bg-border rounded-full overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${confidence}%` }}
            transition={{ duration: 1, delay: 0.3, ease: "easeOut" }}
            className="h-full rounded-full"
            style={{ backgroundColor: color }}
          />
        </div>
      </div>
    </motion.div>
  );
}
