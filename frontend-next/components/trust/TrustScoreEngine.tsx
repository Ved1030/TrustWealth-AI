"use client";

import { motion } from "framer-motion";
import { Shield, TrendingUp, TrendingDown, Brain } from "lucide-react";
import { ProgressRing } from "@/components/ui/ProgressRing";
import type { TrustScore } from "@/types/trust";

const gradeColors: Record<string, string> = {
  elite: "var(--success)", trusted: "var(--primary)", moderate: "var(--warning)", risky: "var(--danger)", unstable: "var(--danger)",
};
const gradeGradients: Record<string, string> = {
  elite: "from-success/20 to-success/5", trusted: "from-primary/20 to-primary/5", moderate: "from-warning/20 to-warning/5", risky: "from-danger/20 to-danger/5", unstable: "from-danger/30 to-danger/10",
};

export function TrustScoreEngine({ score }: { score: TrustScore }) {
  const color = gradeColors[score.grade] || "var(--muted)";
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="rounded-2xl border border-border glass overflow-hidden relative">
      <div className={`absolute inset-0 bg-gradient-to-br ${gradeGradients[score.grade] || ""}`} />
      <div className="relative p-6 lg:p-8">
        <div className="flex items-center gap-2 mb-6">
          <Shield size={20} className="text-primary" />
          <h2 className="text-lg font-bold text-foreground">AI Trust Score Engine</h2>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-[auto_1fr] gap-8 items-center">
          <div className="flex flex-col items-center">
            <ProgressRing value={score.overall} size={140} strokeWidth={10} color={color} />
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="mt-3 px-4 py-1.5 rounded-full border text-xs font-bold font-mono uppercase tracking-wider"
              style={{ borderColor: color + "40", color, backgroundColor: color + "10" }}
            >
              {score.grade}
            </motion.div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-border/60 bg-white/[0.03] p-4">
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1">AI Confidence</p>
              <p className="text-2xl font-bold text-foreground font-mono">{score.confidence}%</p>
            </div>
            <div className="rounded-xl border border-border/60 bg-white/[0.03] p-4">
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1">Trust Trend</p>
              <div className="flex items-center gap-1.5">
                {score.trend >= 0 ? <TrendingUp size={18} className="text-success" /> : <TrendingDown size={18} className="text-danger" />}
                <span className={`text-2xl font-bold font-mono ${score.trend >= 0 ? "text-success" : "text-danger"}`}>{Math.abs(score.trend)}%</span>
              </div>
            </div>
            <div className="rounded-xl border border-border/60 bg-white/[0.03] p-4">
              <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-1">Classification</p>
              <div className="flex items-center gap-1.5">
                <Brain size={16} className="text-primary" />
                <span className="text-sm font-bold text-foreground">{score.classification}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
