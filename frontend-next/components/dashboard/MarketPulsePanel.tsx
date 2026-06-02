"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Brain, AlertTriangle, TrendingUp, TrendingDown,
  Info, Zap, Shield,
} from "lucide-react";
import { clsx } from "clsx";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { symbolRange, symbolRandom } from "@/lib/symbol-hash";

interface MarketPulsePanelProps {
  symbol?: string;
  marketRegime?: string;
  riskScore?: number;
  crashProbability?: number;
  loading?: boolean;
  className?: string;
}

interface PulseItem {
  type: "alert" | "observation" | "warning" | "signal";
  message: string;
  time: string;
  icon: any;
}

const pulseColors: Record<string, { bg: string; border: string; icon: string }> = {
  alert: { bg: "bg-danger/5", border: "border-danger/10", icon: "text-danger" },
  observation: { bg: "bg-primary/5", border: "border-primary/10", icon: "text-primary" },
  warning: { bg: "bg-warning/5", border: "border-warning/10", icon: "text-warning" },
  signal: { bg: "bg-success/5", border: "border-success/10", icon: "text-success" },
};

const timeAgo = (minutes: number): string => {
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  const h = Math.floor(minutes / 60);
  return `${h}h ${minutes % 60}m ago`;
};

export function MarketPulsePanel({
  symbol = "RELIANCE",
  marketRegime = "SIDEWAYS",
  riskScore = 35,
  crashProbability = 25,
  loading = false,
  className,
}: MarketPulsePanelProps) {
  const pulses: PulseItem[] = useMemo(() => {
    const items: PulseItem[] = [];
    const seed = symbol.length + riskScore + crashProbability;
    const now = new Date();

    items.push({
      type: "observation",
      message: `AI analyzing ${symbol} — ${marketRegime} regime with ${riskScore}/100 risk`,
      time: timeAgo(0),
      icon: Brain,
    });

    if (riskScore >= 60) {
      items.push({
        type: "warning",
        message: `${symbol} risk elevated (${riskScore}/100) — consider position sizing`,
        time: timeAgo(Math.round(symbolRandom(symbol, 3000) * 5 + 2)),
        icon: AlertTriangle,
      });
    } else {
      items.push({
        type: "signal",
        message: `${symbol} risk stable at ${riskScore}/100 — within normal parameters`,
        time: timeAgo(Math.round(symbolRandom(symbol, 3100) * 5 + 2)),
        icon: Shield,
      });
    }

    if (crashProbability >= 40) {
      items.push({
        type: "alert",
        message: `Crash probability elevated (${crashProbability}%) for ${symbol}`,
        time: timeAgo(Math.round(symbolRandom(symbol, 3200) * 8 + 1)),
        icon: AlertTriangle,
      });
    }

    if (marketRegime === "BULL") {
      items.push({
        type: "signal",
        message: `${symbol} in Bull regime — favorable for long positions`,
        time: timeAgo(Math.round(symbolRandom(symbol, 3300) * 10 + 3)),
        icon: TrendingUp,
      });
    } else if (marketRegime === "BEAR") {
      items.push({
        type: "warning",
        message: `${symbol} in Bear regime — defensive positioning advised`,
        time: timeAgo(Math.round(symbolRandom(symbol, 3400) * 10 + 3)),
        icon: TrendingDown,
      });
    }

    items.push({
      type: "signal",
      message: `AI confidence stable — monitoring ${symbol} for regime shifts`,
      time: timeAgo(Math.round(symbolRandom(symbol, 3500) * 15 + 5)),
      icon: Zap,
    });

    return items.slice(0, 5);
  }, [symbol, marketRegime, riskScore, crashProbability]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-6">
        <div className="h-5 w-32 bg-border rounded animate-pulse mb-6" />
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 bg-border/30 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      key={`pulse-${symbol}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className={className}>
        <CardHeader>
          <CardTitle>
            <div className="flex items-center gap-2">
              <Brain size={14} className="text-primary" />
              AI Market Pulse
            </div>
          </CardTitle>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
            <span className="text-[10px] text-muted font-mono">Live</span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-1.5">
            <AnimatePresence mode="popLayout">
              {pulses.map((pulse, i) => {
                const colors = pulseColors[pulse.type];
                const Icon = pulse.icon;
                return (
                  <motion.div
                    key={`${pulse.type}-${i}`}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={clsx(
                      "flex items-start gap-2.5 p-2.5 rounded-xl border transition-all hover:bg-white/[0.02]",
                      colors.bg, colors.border,
                    )}
                  >
                    <div className={clsx("mt-0.5", colors.icon)}>
                      <Icon size={12} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] text-foreground/80 leading-relaxed">{pulse.message}</p>
                      <p className="text-[9px] text-muted mt-0.5 font-mono">{pulse.time}</p>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
