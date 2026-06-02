"use client";

import { motion } from "framer-motion";
import { Lightbulb, TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { TrustExplanation } from "@/types/trust";

const typeIcons = { positive: TrendingUp, negative: TrendingDown, neutral: Minus };
const typeColors = { positive: "var(--success)", negative: "var(--danger)", neutral: "var(--muted)" };

export function TrustExplanationPanel({ explanations }: { explanations: TrustExplanation[] }) {
  if (!explanations?.length) return null;
  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center gap-2 mb-4">
        <Lightbulb size={14} className="text-primary" />
        <h3 className="text-sm font-bold text-foreground">AI Trust Explanation Engine</h3>
      </div>
      <div className="space-y-2">
        {explanations.map((exp, i) => {
          const Icon = typeIcons[exp.type];
          const color = typeColors[exp.type];
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-start gap-3 rounded-xl border border-border/60 bg-white/[0.02] p-3.5"
            >
              <Icon size={14} style={{ color }} className="mt-0.5 shrink-0" />
              <div className="flex-1">
                <p className="text-xs text-foreground">{exp.reason}</p>
                <span className="text-[9px] text-muted-foreground font-mono">Impact: {exp.impact > 0 ? "+" : ""}{exp.impact}pts</span>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
