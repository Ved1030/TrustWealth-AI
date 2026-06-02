"use client";

import { useEffect, useRef, useState, memo } from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import { TrendingUp, TrendingDown, Minus, LucideIcon } from "lucide-react";

type TrendDirection = "up" | "down" | "neutral";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  trend?: TrendDirection;
  trendValue?: string;
  color?: string;
  icon: LucideIcon;
  progress?: number;
  loading?: boolean;
  className?: string;
}

const trendConfig: Record<TrendDirection, { icon: LucideIcon; className: string }> = {
  up: {
    icon: TrendingUp,
    className: "text-success bg-success/10 border-success/20",
  },
  down: {
    icon: TrendingDown,
    className: "text-danger bg-danger/10 border-danger/20",
  },
  neutral: {
    icon: Minus,
    className: "text-warning bg-warning/10 border-warning/20",
  },
};

function AnimatedCounter({ value, duration = 800 }: { value: string | number; duration?: number }) {
  const [display, setDisplay] = useState(value);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const num = typeof value === "string" ? parseFloat(value.replace(/[₹,%]/g, "")) : value;
    if (isNaN(num)) {
      setDisplay(value);
      return;
    }
    const suffix = typeof value === "string" ? value.replace(/[\d.]/g, "") : "";
    const start = performance.now();
    const animate = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = num * eased;
      setDisplay(current.toFixed(1) + suffix);
      if (progress < 1) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
  }, [value, duration]);

  return <span ref={ref}>{display}</span>;
}

export const MetricCard = memo(function MetricCard({
  title,
  value,
  subtitle,
  trend = "neutral",
  trendValue,
  color = "var(--primary)",
  icon: Icon,
  progress,
  loading = false,
  className,
}: MetricCardProps) {
  const trendInfo = trendConfig[trend];
  const TrendIcon = trendInfo.icon;

  if (loading) {
    return (
      <div className={twMerge(
        "relative overflow-hidden rounded-2xl border border-border bg-card/60 p-5",
        className
      )}>
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/[0.02] to-transparent animate-shimmer" />
        <div className="space-y-3">
          <div className="h-3 w-20 bg-border rounded" />
          <div className="h-8 w-28 bg-border rounded" />
          <div className="h-2 w-16 bg-border rounded" />
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2, transition: { duration: 0.2 } }}
      className={twMerge(
        clsx(
          "group relative overflow-hidden rounded-2xl border transition-all duration-300",
          "glass",
          "border-border hover:border-border/80",
          "hover:shadow-[0_0_30px_rgba(0,229,255,0.03)]",
          "p-5 flex flex-col",
        ),
        className
      )}
    >
      <div
        className="absolute -bottom-12 -right-12 w-36 h-36 rounded-full opacity-[0.03] blur-3xl pointer-events-none transition-opacity duration-500 group-hover:opacity-[0.06]"
        style={{ backgroundColor: color }}
      />

      <div className="flex items-start justify-between mb-3">
        <div className={clsx(
          "flex items-center justify-center w-10 h-10 rounded-xl border transition-all duration-300",
          "bg-white/[0.03] border-border group-hover:border-border/60",
        )}>
          <Icon size={18} style={{ color }} />
        </div>
        {trend && (
          <div className={clsx(
            "flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border",
            trendInfo.className,
          )}>
            <TrendIcon size={12} />
            <span>{trendValue || (trend === "up" ? "+" : trend === "down" ? "-" : "")}</span>
          </div>
        )}
      </div>

      <div className="flex-1">
        <h3 className="text-[11px] font-semibold text-muted uppercase tracking-widest mb-1.5">
          {title}
        </h3>
        <div className="text-2xl font-bold text-foreground tracking-tight font-sans">
          <AnimatedCounter value={value} />
        </div>
      </div>

      {subtitle && (
        <div className="mt-3 pt-3 border-t border-border/50">
          <p className="text-[11px] text-muted font-medium flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-current opacity-40" />
            {subtitle}
          </p>
        </div>
      )}

      {typeof progress === "number" && (
        <div className="mt-3">
          <div className="h-1 bg-border rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(progress, 100)}%` }}
              transition={{ duration: 1, ease: "easeOut" }}
              className="h-full rounded-full"
              style={{ backgroundColor: color }}
            />
          </div>
        </div>
      )}
    </motion.div>
  );
});
