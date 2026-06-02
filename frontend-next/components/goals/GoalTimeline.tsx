"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Circle, Target } from "lucide-react";
import type { Milestone } from "@/types/goals";

const formatCurrency = (v: number) => {
  if (v >= 10000000) return `₹${(v / 10000000).toFixed(1)}Cr`;
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  return `₹${(v / 1000).toFixed(0)}K`;
};

export function GoalTimeline({ milestones, goalName }: { milestones: Milestone[]; goalName: string }) {
  const completed = milestones.filter(m => m.achieved).length;
  const total = milestones.length;

  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-sm font-bold text-foreground">Financial Journey — {goalName}</h3>
          <p className="text-[11px] text-muted-foreground font-mono">{completed}/{total} milestones achieved</p>
        </div>
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Target size={14} className="text-primary" />
          <span>AI Roadmap</span>
        </div>
      </div>

      <div className="relative">
        <div className="absolute left-[19px] top-2 bottom-2 w-[2px] bg-border" />

        <div className="space-y-6">
          {milestones.map((milestone, i) => (
            <motion.div
              key={milestone.year}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1, duration: 0.4 }}
              className="relative flex items-start gap-4"
            >
              <div className="relative z-10 mt-0.5">
                {milestone.achieved ? (
                  <CheckCircle2 size={16} className="text-success" />
                ) : (
                  <Circle size={16} className="text-muted" />
                )}
              </div>

              <div className={`flex-1 rounded-xl border p-3.5 transition-all duration-300 ${
                milestone.achieved
                  ? "border-success/20 bg-success/[0.03]"
                  : "border-border/60 bg-white/[0.02] hover:border-border/40"
              }`}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-bold text-foreground font-mono">{milestone.year}</span>
                  <span className={`text-xs font-mono font-bold ${milestone.achieved ? "text-success" : "text-foreground"}`}>
                    {formatCurrency(milestone.amount)}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">{milestone.label}</p>
                {milestone.achieved && (
                  <div className="mt-2 flex items-center gap-1">
                    <span className="text-[10px] text-success font-mono">ACHIEVED</span>
                    <div className="w-1 h-1 rounded-full bg-success animate-pulse-glow" />
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
