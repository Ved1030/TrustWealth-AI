"use client";

import { motion } from "framer-motion";
import { Grid3X3 } from "lucide-react";
import type { TrustHeatmapItem } from "@/types/trust";

const gradeColors: Record<string, string> = {
  elite: "bg-success/20 text-success border-success/30",
  trusted: "bg-primary/15 text-primary border-primary/25",
  moderate: "bg-warning/15 text-warning border-warning/25",
  risky: "bg-danger/15 text-danger border-danger/25",
  unstable: "bg-danger/25 text-danger border-danger/35",
};

export function TrustHeatmap({ data }: { data: TrustHeatmapItem[] }) {
  if (!data?.length) return null;
  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center gap-2 mb-4">
        <Grid3X3 size={14} className="text-primary" />
        <h3 className="text-sm font-bold text-foreground">Trust Heatmap</h3>
      </div>
      <div className="space-y-3">
        {data.map((sector, i) => (
          <motion.div
            key={`${sector.sector}-${i}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5">{sector.sector}</p>
            <div className="flex flex-wrap gap-1.5">
              {sector.companies.map((c, i2) => (
                <span
                  key={`${c.name}-${i2}`}
                  className={`px-2.5 py-1 text-[10px] font-mono font-bold rounded-lg border ${gradeColors[c.grade] || "bg-white/[0.03] text-muted-foreground border-border/40"}`}
                >
                  {c.name} {c.trustScore}
                </span>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
