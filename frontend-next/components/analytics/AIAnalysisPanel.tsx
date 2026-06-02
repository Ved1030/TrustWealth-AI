"use client";

import { motion } from "framer-motion";
import { clsx } from "clsx";
import {
  Brain, TrendingUp, TrendingDown, Shield, Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";

interface AIAnalysisPanelProps {
  symbol?: string;
  recommendation?: string;
  confidence?: number;
  trustScore?: number;
  sentimentLabel?: string;
  sentimentScore?: number;
  regime?: string;
  loading?: boolean;
  className?: string;
}

function badgeVariant(rec: string) {
  const r = (rec || "").toUpperCase();
  if (r === "BUY") return "success" as const;
  if (r === "SELL") return "danger" as const;
  return "warning" as const;
}

function sentimentColor(score: number) {
  if (score >= 65) return "var(--success)";
  if (score >= 45) return "var(--warning)";
  return "var(--danger)";
}

function regimeEmoji(regime: string) {
  const r = (regime || "").toUpperCase();
  if (r === "BULL") return { icon: TrendingUp, color: "text-success", label: "Bullish" };
  if (r === "BEAR") return { icon: TrendingDown, color: "text-danger", label: "Bearish" };
  return { icon: TrendingUp, color: "text-warning", label: "Sideways" };
}

export function AIAnalysisPanel({
  symbol = "RELIANCE",
  recommendation = "HOLD",
  confidence = 75,
  trustScore = 72,
  sentimentLabel = "Neutral",
  sentimentScore = 50,
  regime = "SIDEWAYS",
  loading = false,
  className,
}: AIAnalysisPanelProps) {
  if (loading) {
    return (
      <div className={clsx("rounded-2xl border border-border bg-card/40 p-5", className)}>
        <div className="space-y-3">
          <div className="h-4 w-32 bg-border rounded animate-pulse" />
          <div className="h-16 bg-border/30 rounded-xl animate-pulse" />
          <div className="h-10 bg-border/30 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  const regimeInfo = regimeEmoji(regime);
  const RegimeIcon = regimeInfo.icon;

  return (
    <motion.div
      key={symbol}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={clsx(
        "rounded-2xl border border-primary/10 bg-card/40 overflow-hidden",
        className
      )}
    >
      <div className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary/10 to-success/10 border border-primary/20 flex items-center justify-center">
              <Brain size={16} className="text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-foreground">AI Analysis</span>
                <Sparkles size={10} className="text-warning" />
              </div>
              <span className="text-[10px] text-muted font-medium">{symbol}</span>
            </div>
          </div>
          <Badge variant={badgeVariant(recommendation)}>
            {recommendation}
          </Badge>
        </div>

        <div className="p-3 rounded-xl bg-primary/5 border border-primary/10 mb-3">
          <p className="text-sm text-foreground/80 leading-relaxed">
            AI recommends <span className="text-foreground font-bold">{recommendation}</span> on{" "}
            {symbol} with <span className="text-foreground font-bold">{confidence}%</span> confidence.
            {sentimentLabel !== "Neutral" && (
              <> {sentimentLabel} sentiment detected ({sentimentScore}/100).</>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap mb-3">
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/[0.03] border border-border">
            <Shield size={11} className="text-primary" />
            <span className="text-[10px] font-semibold text-primary">Trust: {trustScore}%</span>
          </div>
          <div
            className={clsx(
              "flex items-center gap-1.5 px-2 py-1 rounded-lg border",
              confidence >= 70 ? "bg-success/5 border-success/20" : "bg-warning/5 border-warning/20"
            )}
          >
            <TrendingUp size={11} className={confidence >= 70 ? "text-success" : "text-warning"} />
            <span className={clsx("text-[10px] font-semibold", confidence >= 70 ? "text-success" : "text-warning")}>
              {confidence}% conf
            </span>
          </div>
          <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border bg-white/[0.03] border-border ${regimeInfo.color}`}>
            <RegimeIcon size={11} />
            <span className="text-[10px] font-semibold">{regimeInfo.label}</span>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-border/50">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] text-muted font-semibold uppercase tracking-wider">
              Sentiment
            </span>
            <span
              className="text-[10px] font-bold font-mono"
              style={{ color: sentimentColor(sentimentScore) }}
            >
              {sentimentScore}/100
            </span>
          </div>
          <div className="h-1.5 bg-border rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${sentimentScore}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className="h-full rounded-full"
              style={{ backgroundColor: sentimentColor(sentimentScore) }}
            />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
