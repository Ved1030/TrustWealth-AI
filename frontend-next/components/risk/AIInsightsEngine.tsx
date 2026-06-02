"use client";

import { motion } from "framer-motion";
import { Brain, Lightbulb, AlertTriangle, Info, CheckCircle, Zap, TrendingUp, Shield } from "lucide-react";

interface Insight {
  type: string;
  message: string;
}

interface Props {
  insights: Insight[];
  loading: boolean;
}

const typeConfig: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string; bg: string; border: string }> = {
  danger: { icon: AlertTriangle, color: "text-red-400", bg: "bg-red-500/5", border: "border-red-500/20" },
  warning: { icon: AlertTriangle, color: "text-amber-400", bg: "bg-amber-500/5", border: "border-amber-500/20" },
  success: { icon: CheckCircle, color: "text-emerald-400", bg: "bg-emerald-500/5", border: "border-emerald-500/20" },
  info: { icon: Info, color: "text-cyan-400", bg: "bg-cyan-500/5", border: "border-cyan-500/20" },
};

export default function AIInsightsEngine({ insights, loading }: Props) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-6 w-48 bg-deep rounded" />
          <div className="h-4 w-64 bg-deep rounded" />
          <div className="space-y-2 mt-4">
            {[...Array(4)].map((_, i) => <div key={i} className="h-12 bg-deep rounded-lg" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!insights || insights.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <Brain className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">AI insights unavailable</p>
      </div>
    );
  }

  const criticalCount = insights.filter((i) => i.type === "danger").length;
  const warningCount = insights.filter((i) => i.type === "warning").length;
  const positiveCount = insights.filter((i) => i.type === "success").length;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.4 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-indigo-500/20 border border-purple-500/20 flex items-center justify-center">
              <Brain className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">AI Insights Engine</h3>
              <p className="text-xs text-muted-foreground">Intelligent risk analysis & recommendations</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {criticalCount > 0 && (
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/20">
                <AlertTriangle className="w-3 h-3 text-red-400" />
                <span className="text-[10px] font-bold text-red-400">{criticalCount} Critical</span>
              </div>
            )}
            {positiveCount > 0 && (
              <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                <CheckCircle className="w-3 h-3 text-emerald-400" />
                <span className="text-[10px] font-bold text-emerald-400">{positiveCount} Positive</span>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2">
          {insights.map((insight, i) => {
            const cfg = typeConfig[insight.type] || typeConfig.info;
            const Icon = cfg.icon;
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                className={`flex items-start gap-3 p-3 rounded-xl ${cfg.bg} ${cfg.border} border`}
              >
                <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${cfg.color}`} />
                <p className="text-xs text-foreground/90 leading-relaxed">{insight.message}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
