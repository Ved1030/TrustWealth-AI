"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Award, TrendingUp, TrendingDown, BarChart3, Target,
  Clock, Sparkles, Brain, ArrowUpRight, ArrowDownRight,
} from "lucide-react";
import { clsx } from "clsx";

interface RecommendationAccuracyData {
  accuracy: number;
  successful_predictions: number;
  total_calls: number;
  failed_calls: number;
  average_return: number;
  accuracy_30d: number;
  accuracy_90d: number;
  trend: string;
  strongest_category: string;
  best_performing_sector: string;
  worst_performing_sector: string;
}

interface RecommendationAccuracyProps {
  data?: RecommendationAccuracyData | null;
  loading?: boolean;
}

function AnimatedCounter({ value, suffix = "" }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (value === 0) return;
    const duration = 1200;
    const steps = 30;
    const increment = value / steps;
    let current = 0;
    const timer = setInterval(() => {
      current += increment;
      if (current >= value) {
        setDisplay(value);
        clearInterval(timer);
      } else {
        setDisplay(Math.round(current));
      }
    }, duration / steps);
    return () => clearInterval(timer);
  }, [value]);

  return <>{display}{suffix}</>;
}

function ProgressRing({ value, size = 96, strokeWidth = 8 }: { value: number; size?: number; strokeWidth?: number }) {
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - value / 100);
  const isGood = value >= 75;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg className="w-full h-full -rotate-90" viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke="var(--border)" strokeWidth={strokeWidth}
        />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none"
          stroke={isGood ? "var(--success)" : "var(--warning)"}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 1.4, ease: "easeOut" }}
          style={{ filter: isGood ? "drop-shadow(0 0 8px var(--glow-success))" : "drop-shadow(0 0 8px var(--glow-warning))" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.6, ease: "easeOut" }}
          className="text-2xl font-bold text-foreground"
        >
          {value}%
        </motion.span>
        <span className="text-[8px] text-muted-foreground uppercase tracking-wider mt-0.5">Accuracy</span>
      </div>
    </div>
  );
}

function MiniTrendChart({ trend }: { trend: string }) {
  const isUp = trend === "improving";
  const isDown = trend === "declining";
  const points = isUp
    ? "0,28 10,24 20,26 30,18 40,20 50,12 60,14 70,8 80,10 90,4"
    : isDown
    ? "0,4 10,8 20,6 30,14 40,12 50,20 60,18 70,26 80,24 90,28"
    : "0,16 10,14 20,18 30,14 40,16 50,18 60,14 70,16 80,18 90,16";

  return (
    <svg width="100%" height="32" viewBox="0 0 90 32" className="overflow-visible">
      <defs>
        <linearGradient id="trendGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={isUp ? "var(--success)" : isDown ? "var(--danger)" : "var(--warning)"} stopOpacity={0.1} />
          <stop offset="100%" stopColor={isUp ? "var(--success)" : isDown ? "var(--danger)" : "var(--warning)"} stopOpacity={0.6} />
        </linearGradient>
      </defs>
      <polyline
        fill="none"
        stroke={isUp ? "var(--success)" : isDown ? "var(--danger)" : "var(--warning)"}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
        className="animate-float"
      />
      <circle
        cx={isUp ? 90 : isDown ? 0 : 45}
        cy={isUp ? 4 : isDown ? 28 : 16}
        r="2.5"
        fill={isUp ? "var(--success)" : isDown ? "var(--danger)" : "var(--warning)"}
        style={{ filter: `drop-shadow(0 0 6px ${isUp ? "var(--success)" : isDown ? "var(--danger)" : "var(--warning)"})` }}
      />
    </svg>
  );
}

export default function RecommendationAccuracy({
  data,
  loading,
}: RecommendationAccuracyProps) {
  if (loading) {
    return (
      <div className="rounded-xl bg-card border border-border p-5 animate-pulse space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-white/5" />
          <div className="space-y-2">
            <div className="h-4 w-40 bg-white/5 rounded" />
            <div className="h-3 w-24 bg-white/5 rounded" />
          </div>
        </div>
        <div className="flex justify-center py-4">
          <div className="w-24 h-24 rounded-full bg-white/5" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-12 bg-white/5 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const TrendIcon = data.trend === "improving" ? TrendingUp : TrendingDown;
  const isGood = data.accuracy >= 75;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="rounded-xl bg-card border border-border overflow-hidden"
    >
      <div className="px-4 pt-3.5 pb-3 border-b border-border/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center">
              <Award size={14} className="text-primary" />
            </div>
            <div>
              <span className="text-sm font-bold text-foreground">AI Performance Analytics</span>
              <span className="block text-[10px] text-muted-foreground mt-0.5">
                Accuracy & reliability tracking
              </span>
            </div>
          </div>
          <div className={clsx(
            "flex items-center gap-1.5 px-2 py-1 rounded-lg text-[10px] font-semibold",
            data.trend === "improving"
              ? "bg-success/10 text-success border border-success/20"
              : data.trend === "declining"
              ? "bg-danger/10 text-danger border border-danger/20"
              : "bg-warning/10 text-warning border border-warning/20"
          )}>
            <TrendIcon size={10} />
            <span className="capitalize">{data.trend}</span>
          </div>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <div className="flex items-center gap-5">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="shrink-0"
          >
            <ProgressRing value={data.accuracy} />
          </motion.div>

          <div className="flex-1 min-w-0 space-y-3">
            <MiniTrendChart trend={data.trend} />

            <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <Sparkles size={10} className="text-success" />
                  Correct
                </span>
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.4, delay: 0.4 }}
                  className="text-[11px] font-bold text-success"
                >
                  <AnimatedCounter value={data.successful_predictions} />
                </motion.span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <BarChart3 size={10} className="text-primary" />
                  Avg Return
                </span>
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.4, delay: 0.5 }}
                  className="text-[11px] font-bold text-success"
                >
                  +<AnimatedCounter value={data.average_return} />%
                </motion.span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <TrendingDown size={10} className="text-danger" />
                  Missed
                </span>
                <span className="text-[11px] font-bold text-danger">
                  <AnimatedCounter value={data.failed_calls} />
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                  <Brain size={10} className="text-purple" />
                  Reliability
                </span>
                <span className={clsx("text-[11px] font-bold", isGood ? "text-success" : "text-warning")}>
                  {isGood ? "High" : "Medium"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { label: "30-Day", value: data.accuracy_30d },
            { label: "Overall", value: data.accuracy },
            { label: "90-Day", value: data.accuracy_90d },
          ].map((item, i) => (
            <div key={`${item.label}-${i}`} className="rounded-lg bg-white/[0.03] border border-border/40 p-2.5">
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">{item.label}</span>
                <span className={clsx("text-[10px] font-bold", item.value >= 75 ? "text-success" : "text-warning")}>
                  {item.value}%
                </span>
              </div>
              <div className="h-1 bg-border/30 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${item.value}%` }}
                  transition={{ duration: 0.8, delay: 0.3 }}
                  className={clsx(
                    "h-full rounded-full",
                    item.value >= 75 ? "bg-success" : "bg-warning"
                  )}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-lg bg-success/5 border border-success/10 p-2.5">
            <div className="flex items-center gap-1 mb-1">
              <ArrowUpRight size={10} className="text-success" />
              <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Best Sector</span>
            </div>
            <p className="text-[11px] font-bold text-success truncate">{data.best_performing_sector}</p>
          </div>
          <div className="rounded-lg bg-danger/5 border border-danger/10 p-2.5">
            <div className="flex items-center gap-1 mb-1">
              <ArrowDownRight size={10} className="text-danger" />
              <span className="text-[9px] font-semibold text-muted-foreground uppercase tracking-wider">Weakest Sector</span>
            </div>
            <p className="text-[11px] font-bold text-danger truncate">{data.worst_performing_sector}</p>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-border/30">
          <div className="flex items-center gap-1.5">
            <Target size={10} className="text-primary" />
            <span className="text-[9px] text-muted-foreground uppercase tracking-wider">Best Category</span>
            <span className="text-[10px] font-bold text-primary">{data.strongest_category}</span>
          </div>
          <div className="flex items-center gap-1">
            <Clock size={9} className="text-muted-foreground" />
            <span className="text-[9px] text-muted-foreground">
              <span className="font-semibold text-foreground">{data.total_calls}</span> predictions
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
