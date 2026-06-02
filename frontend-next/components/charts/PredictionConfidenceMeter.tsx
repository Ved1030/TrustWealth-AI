"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Brain, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { clsx } from "clsx";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";

interface PredictionConfidenceMeterProps {
  symbol?: string;
  confidence?: number;
  recommendation?: string;
  loading?: boolean;
  className?: string;
}

function confidenceColor(score: number): string {
  if (score >= 80) return "var(--success)";
  if (score >= 60) return "var(--primary)";
  if (score >= 40) return "var(--warning)";
  return "var(--danger)";
}

function confidenceLabel(score: number): string {
  if (score >= 85) return "Very High";
  if (score >= 70) return "High";
  if (score >= 55) return "Moderate";
  if (score >= 40) return "Low";
  return "Very Low";
}

export function PredictionConfidenceMeter({
  symbol = "RELIANCE",
  confidence = 78,
  recommendation = "HOLD",
  loading = false,
  className,
}: PredictionConfidenceMeterProps) {
  const color = useMemo(() => confidenceColor(confidence), [confidence]);
  const label = useMemo(() => confidenceLabel(confidence), [confidence]);
  const dashOffset = ((100 - confidence) / 100) * 283;

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-6">
        <div className="h-5 w-40 bg-border rounded animate-pulse mb-6" />
        <div className="flex justify-center">
          <div className="w-[140px] h-[140px] bg-border/30 rounded-full animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <motion.div
      key={`pred-${symbol}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className={className}>
        <CardHeader>
          <CardTitle>
            <div className="flex items-center gap-2">
              <Brain size={14} className="text-primary" />
              Prediction Confidence
            </div>
          </CardTitle>
          <span className="text-[10px] font-semibold text-muted">{symbol}</span>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center">
            <div className="relative w-[140px] h-[140px] mb-3">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="45" fill="none" stroke="var(--border)" strokeWidth="6" />
                <motion.circle
                  cx="50" cy="50" r="45" fill="none"
                  stroke={color} strokeWidth="6" strokeLinecap="round"
                  strokeDasharray="283"
                  initial={{ strokeDashoffset: 283 }}
                  animate={{ strokeDashoffset: dashOffset }}
                  transition={{ duration: 1, ease: "easeOut" }}
                  style={{ filter: `drop-shadow(0 0 6px ${color})` }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <motion.span
                  key={confidence}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-2xl font-bold font-mono"
                  style={{ color }}
                >
                  {confidence}%
                </motion.span>
                <span className="text-[9px] text-muted font-medium">{label}</span>
              </div>
            </div>

            <div className="w-full space-y-2">
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.02] border border-border">
                <span className="text-[10px] text-muted">Recommendation</span>
                <span className={clsx(
                  "text-[11px] font-bold",
                  recommendation === "BUY" && "text-success",
                  recommendation === "SELL" && "text-danger",
                  recommendation === "HOLD" && "text-warning",
                )}>
                  {recommendation}
                </span>
              </div>
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/[0.02] border border-border">
                <span className="text-[10px] text-muted">AI Certainty</span>
                <div className="flex items-center gap-1">
                  {confidence >= 70 ? (
                    <TrendingUp size={10} className="text-success" />
                  ) : confidence >= 40 ? (
                    <Minus size={10} className="text-warning" />
                  ) : (
                    <TrendingDown size={10} className="text-danger" />
                  )}
                  <span className="text-[11px] font-bold text-foreground font-mono">{confidence}%</span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
