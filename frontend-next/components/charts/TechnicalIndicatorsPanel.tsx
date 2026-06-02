"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { Activity, TrendingUp, TrendingDown } from "lucide-react";
import { clsx } from "clsx";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { symbolRange } from "@/lib/symbol-hash";

interface TechnicalIndicatorsPanelProps {
  symbol?: string;
  loading?: boolean;
  className?: string;
}

interface Indicator {
  label: string;
  value: string;
  signal: "bullish" | "bearish" | "neutral";
  sub: string;
}

export function TechnicalIndicatorsPanel({
  symbol = "RELIANCE",
  loading = false,
  className,
}: TechnicalIndicatorsPanelProps) {
  const indicators: Indicator[] = useMemo(() => {
    const rsi = Math.round(symbolRange(symbol, 1000, 25, 75));
    const macdSignal = symbolRange(symbol, 1100, -3, 3);
    const sma50 = symbolRange(symbol, 1200, 2400, 3600);
    const sma200 = symbolRange(symbol, 1300, 2200, 3400);
    const bbUpper = symbolRange(symbol, 1400, 2800, 4200);
    const bbLower = symbolRange(symbol, 1500, 1800, 2800);

    return [
      {
        label: "RSI (14)",
        value: rsi.toFixed(1),
        signal: rsi > 60 ? "bullish" : rsi < 40 ? "bearish" : "neutral",
        sub: rsi > 60 ? "Momentum bullish" : rsi < 40 ? "Oversold" : "Range-bound",
      },
      {
        label: "MACD",
        value: macdSignal > 0 ? `+${macdSignal.toFixed(1)}` : macdSignal.toFixed(1),
        signal: macdSignal > 0 ? "bullish" : "bearish",
        sub: macdSignal > 0 ? "Bullish crossover" : "Bearish crossover",
      },
      {
        label: "SMA (50)",
        value: `₹${(sma50 / 1000).toFixed(1)}K`,
        signal: sma50 > sma200 ? "bullish" : "bearish",
        sub: sma50 > sma200 ? "Above 200-SMA" : "Below 200-SMA",
      },
      {
        label: "SMA (200)",
        value: `₹${(sma200 / 1000).toFixed(1)}K`,
        signal: "neutral",
        sub: "Long-term trend",
      },
      {
        label: "Bollinger Upper",
        value: `₹${(bbUpper / 1000).toFixed(1)}K`,
        signal: "neutral",
        sub: bbUpper > sma50 ? "Wide bands" : "Tight bands",
      },
      {
        label: "Bollinger Lower",
        value: `₹${(bbLower / 1000).toFixed(1)}K`,
        signal: "neutral",
        sub: "Support level",
      },
    ];
  }, [symbol]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-6">
        <div className="h-5 w-40 bg-border rounded animate-pulse mb-6" />
        <div className="grid grid-cols-2 gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-16 bg-border/30 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const bullishCount = indicators.filter((i) => i.signal === "bullish").length;
  const bearishCount = indicators.filter((i) => i.signal === "bearish").length;

  return (
    <motion.div
      key={`tech-${symbol}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className={className}>
        <CardHeader>
          <CardTitle>
            <div className="flex items-center gap-2">
              <Activity size={14} className="text-primary" />
              Technical Indicators
            </div>
          </CardTitle>
          <div className="flex items-center gap-2 text-[10px] font-mono">
            <span className="text-success">{bullishCount} bullish</span>
            <span className="text-muted">/</span>
            <span className="text-danger">{bearishCount} bearish</span>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2">
            {indicators.map((ind, i) => (
              <div
                key={`${ind.label}-${i}`}
                className={clsx(
                  "p-2.5 rounded-xl border transition-all",
                  ind.signal === "bullish" && "bg-success/5 border-success/10",
                  ind.signal === "bearish" && "bg-danger/5 border-danger/10",
                  ind.signal === "neutral" && "bg-white/[0.02] border-border/50",
                )}
              >
                <div className="flex items-center justify-between mb-0.5">
                  <span className="text-[10px] font-semibold text-muted">{ind.label}</span>
                  {ind.signal === "bullish" && <TrendingUp size={10} className="text-success" />}
                  {ind.signal === "bearish" && <TrendingDown size={10} className="text-danger" />}
                </div>
                <p className="text-xs font-bold text-foreground font-mono">{ind.value}</p>
                <p className="text-[9px] text-muted mt-0.5">{ind.sub}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
