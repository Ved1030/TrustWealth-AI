"use client";

import { motion } from "framer-motion";
import { Layers, ArrowRight, TrendingUp, Zap, Shield, Activity, DollarSign, BarChart3 } from "lucide-react";
import { clsx } from "clsx";
import type { ThemeItem } from "@/services/recommendations";

interface InvestmentThemesProps {
  themes: ThemeItem[];
  loading?: boolean;
  onViewTheme?: (id: string) => void;
}

const themeIcons: Record<string, React.ElementType> = {
  "ai-boom": Zap,
  "ev-growth": TrendingUp,
  "banking-recovery": BarChart3,
  "pharma-momentum": Activity,
  "dividend-picks": DollarSign,
  "breakout-opportunities": TrendingUp,
};

const themeColors: Record<string, string> = {
  "ai-boom": "text-purple-400 border-purple-500/30 bg-purple-500/10",
  "ev-growth": "text-emerald-400 border-emerald-500/30 bg-emerald-500/10",
  "banking-recovery": "text-blue-400 border-blue-500/30 bg-blue-500/10",
  "pharma-momentum": "text-cyan-400 border-cyan-500/30 bg-cyan-500/10",
  "dividend-picks": "text-warning border-warning/30 bg-warning/10",
  "breakout-opportunities": "text-primary border-primary/30 bg-primary/10",
};

export default function InvestmentThemes({
  themes,
  loading,
  onViewTheme,
}: InvestmentThemesProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl bg-card border border-border/50 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <Layers size={13} className="text-primary" />
        <span className="text-xs font-bold text-foreground">AI Investment Themes</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {themes.map((theme, i) => {
          const Icon = themeIcons[theme.id] || Activity;
          const colorClass = themeColors[theme.id] || "text-primary border-primary/30 bg-primary/10";

          return (
            <motion.div
              key={theme.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04 }}
              className="rounded-xl bg-card border border-border p-3 hover:border-border/80 transition-all cursor-pointer group"
              onClick={() => onViewTheme?.(theme.id)}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className={clsx("w-7 h-7 rounded-lg border flex items-center justify-center", colorClass)}>
                  <Icon size={13} />
                </div>
                <span className="text-xs font-bold text-foreground">{theme.name}</span>
              </div>
              <p className="text-[10px] text-muted-foreground leading-relaxed mb-2 line-clamp-2">
                {theme.description}
              </p>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1">
                  {theme.stocks.slice(0, 4).map((s, i2) => (
                    <div
                      key={`${s.symbol}-${i2}`}
                      className="w-5 h-5 rounded bg-white/5 border border-border/50 flex items-center justify-center text-[7px] font-bold text-muted-foreground"
                      title={s.symbol}
                    >
                      {s.symbol.charAt(0)}
                    </div>
                  ))}
                  {theme.stocks.length > 4 && (
                    <span className="text-[9px] text-muted-foreground">
                      +{theme.stocks.length - 4}
                    </span>
                  )}
                </div>
                <ArrowRight size={11} className="text-muted-foreground group-hover:text-primary transition-colors" />
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
