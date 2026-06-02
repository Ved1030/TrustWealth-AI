"use client";

import { motion } from "framer-motion";
import { Search, AlertTriangle, Shield, Brain } from "lucide-react";
import type { ManipulationRisk } from "@/types/trust";

const probColors = { low: "var(--success)", moderate: "var(--warning)", high: "var(--danger)" };
const probLabels = { low: "Low Risk", moderate: "Moderate Risk", high: "High Risk" };

export function ManipulationRiskScore({ data }: { data: ManipulationRisk }) {
  const color = probColors[data.probability];
  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center gap-2 mb-4">
        <Search size={14} className="text-primary" />
        <h3 className="text-sm font-bold text-foreground">Manipulation Probability Engine</h3>
      </div>
      <div className="flex items-center gap-4 mb-4">
        <div className="rounded-xl border p-4 text-center flex-1" style={{ borderColor: color + "30", backgroundColor: color + "08" }}>
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1">Manipulation Risk</p>
          <p className="text-2xl font-bold font-mono" style={{ color }}>{probLabels[data.probability]}</p>
        </div>
        <div className="rounded-xl border border-border/60 bg-white/[0.02] p-4 text-center flex-1">
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1">AI Confidence</p>
          <div className="flex items-center justify-center gap-1">
            <Brain size={16} className="text-primary" />
            <span className="text-2xl font-bold text-foreground font-mono">{data.aiConfidence}%</span>
          </div>
        </div>
      </div>
      <div className="space-y-1.5">
        <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1.5">Detected Factors</p>
        {data.factors.map((f, i) => (
          <div key={i} className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <AlertTriangle size={10} className="text-warning shrink-0" />
            {f}
          </div>
        ))}
      </div>
    </div>
  );
}
