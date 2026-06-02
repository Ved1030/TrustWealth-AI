"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Skull, ShieldAlert, Flame, Info } from "lucide-react";
import type { RedFlag } from "@/types/trust";

const severityIcons = { critical: Skull, high: ShieldAlert, medium: AlertTriangle, low: Info };
const severityColors = { critical: "var(--danger)", high: "var(--warning)", medium: "var(--warning)", low: "var(--muted)" };

export function RedFlagDetection({ flags }: { flags: RedFlag[] }) {
  if (!flags?.length) return null;
  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center gap-2 mb-4">
        <Flame size={14} className="text-danger" />
        <h3 className="text-sm font-bold text-foreground">AI Red Flag Detection</h3>
        <span className="text-[10px] font-mono text-muted-foreground ml-auto">{flags.length} flags</span>
      </div>
      <div className="space-y-2">
        {flags.map((flag, i) => {
          const Icon = severityIcons[flag.severity];
          const color = severityColors[flag.severity];
          return (
            <motion.div
              key={flag.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-start gap-3 rounded-xl border p-3.5"
              style={{ borderColor: color + "20", backgroundColor: color + "08" }}
            >
              <Icon size={14} style={{ color }} className="mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-xs font-bold text-foreground">{flag.type}</span>
                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded" style={{ backgroundColor: color + "20", color }}>{flag.severity}</span>
                </div>
                <p className="text-[11px] text-muted-foreground">{flag.description}</p>
                <div className="flex gap-3 mt-1.5">
                  <span className="text-[9px] text-muted-foreground">AI confidence: {flag.aiConfidence}%</span>
                  <span className="text-[9px] text-muted-foreground">Impact: -{flag.impact}pts</span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
