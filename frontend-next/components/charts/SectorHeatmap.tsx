"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";
import { clsx } from "clsx";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/Card";
import { symbolRange, symbolRandom, symbolSeed } from "@/lib/symbol-hash";

interface SectorHeatmapProps {
  symbol?: string;
  loading?: boolean;
  className?: string;
}

const SECTORS = [
  "IT", "Banking", "Pharma", "Auto", "FMCG", "Energy",
  "Metal", "Realty", "PSU", "Media",
];

export function SectorHeatmap({
  symbol = "RELIANCE",
  loading = false,
  className,
}: SectorHeatmapProps) {
  const sectors = useMemo(() => {
    const seed = symbolSeed(symbol);
    return SECTORS.map((name, i) => {
      const change = (
        symbolRandom(symbol, 2000 + i) * 8 - 4
      );
      return { name, change: Math.round(change * 100) / 100 };
    });
  }, [symbol]);

  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card/40 p-6">
        <div className="h-5 w-32 bg-border rounded animate-pulse mb-6" />
        <div className="grid grid-cols-5 gap-1.5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-12 bg-border/30 rounded-lg animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      key={`heat-${symbol}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className={className}>
        <CardHeader>
          <CardTitle>Sector Heatmap</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-5 gap-1.5">
            {sectors.map((s, i) => {
              const isUp = s.change >= 0;
              const intensity = Math.min(Math.abs(s.change) / 4, 1);
              return (
                <div
                  key={`${s.name}-${i}`}
                  className={clsx(
                    "relative p-2 rounded-lg border transition-all hover:scale-[1.02] cursor-default",
                    isUp
                      ? "border-success/20"
                      : "border-danger/20",
                  )}
                  style={{
                    backgroundColor: isUp
                      ? `rgba(0, 255, 156, ${0.05 + intensity * 0.2})`
                      : `rgba(255, 77, 77, ${0.05 + intensity * 0.2})`,
                  }}
                >
                  <p className="text-[9px] font-semibold text-muted-foreground leading-tight">{s.name}</p>
                  <div className="flex items-center gap-0.5 mt-0.5">
                    {isUp ? (
                      <TrendingUp size={8} className="text-success" />
                    ) : (
                      <TrendingDown size={8} className="text-danger" />
                    )}
                    <span className={clsx(
                      "text-[10px] font-bold font-mono",
                      isUp ? "text-success" : "text-danger",
                    )}>
                      {isUp ? "+" : ""}{s.change.toFixed(1)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
