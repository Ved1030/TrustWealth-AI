"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Minus, Info } from "lucide-react";
import type { TrustPillar } from "@/types/trust";

const trendIcons = { up: TrendingUp, down: TrendingDown, stable: Minus };
const trendColors = { up: "var(--success)", down: "var(--danger)", stable: "var(--muted)" };

export function TrustPillarsMatrix({ pillars }: { pillars: TrustPillar[] }) {
  return (
    <div className="rounded-2xl border border-border glass p-6">
      <h3 className="text-sm font-bold text-foreground mb-5 flex items-center gap-2">
        <Info size={14} className="text-primary" />
        Trust Pillars Matrix
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {pillars.map((pillar, i) => {
          const TrendIcon = trendIcons[pillar.trend];
          const tColor = trendColors[pillar.trend];
          return (
            <motion.div
              key={`${pillar.name}-${i}`}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              className="rounded-xl border border-border/60 bg-white/[0.02] p-4 hover:border-border/40 transition-all"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground">{pillar.name}</span>
                <TrendIcon size={12} style={{ color: tColor }} />
              </div>
              <div className="flex items-end gap-2 mb-2">
                <span className="text-2xl font-bold text-foreground font-mono">{pillar.score}</span>
                <span className="text-[10px] text-muted-foreground mb-1">/100</span>
              </div>
              <div className="h-1.5 bg-border rounded-full overflow-hidden mb-2">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${pillar.score}%` }}
                  transition={{ duration: 0.8, delay: i * 0.08 }}
                  className="h-full rounded-full"
                  style={{ background: pillar.score >= 70 ? "var(--success)" : pillar.score >= 40 ? "var(--warning)" : "var(--danger)" }}
                />
              </div>
              <p className="text-[10px] text-muted-foreground leading-relaxed">{pillar.explanation}</p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
