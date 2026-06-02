"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Lightbulb, AlertTriangle, CheckCircle, Info, TrendingUp } from "lucide-react";
import type { AIInsight } from "@/types/goals";

const insightIcons: Record<string, typeof Lightbulb> = {
  success: CheckCircle,
  warning: AlertTriangle,
  info: Info,
  achievement: TrendingUp,
};

const insightColors: Record<string, string> = {
  success: "var(--success)",
  warning: "var(--warning)",
  info: "var(--primary)",
  achievement: "var(--purple)",
};

const insightBgColors: Record<string, string> = {
  success: "bg-success/[0.05] border-success/15",
  warning: "bg-warning/[0.05] border-warning/15",
  info: "bg-primary/[0.05] border-primary/15",
  achievement: "bg-purple/[0.05] border-purple/15",
};

export function GoalInsightsFeed({ insights }: { insights: AIInsight[] }) {
  if (!insights?.length) return null;

  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center gap-2 mb-4">
        <Lightbulb size={16} className="text-primary" />
        <h3 className="text-sm font-bold text-foreground">AI Insights Feed</h3>
        <span className="text-[10px] font-mono text-muted-foreground ml-auto">{insights.length} insights</span>
      </div>

      <div className="space-y-2">
        <AnimatePresence>
          {insights.map((insight, i) => {
            const Icon = insightIcons[insight.type] || Info;
            const color = insightColors[insight.type] || "var(--muted)";
            const bg = insightBgColors[insight.type] || "bg-white/[0.02] border-border/40";

            return (
              <motion.div
                key={insight.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                className={`flex items-start gap-3 rounded-xl border p-3.5 ${bg}`}
              >
                <div className="mt-0.5">
                  <Icon size={14} style={{ color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-foreground leading-relaxed">{insight.message}</p>
                  <p className="text-[10px] text-muted-foreground font-mono mt-1">
                    {new Date(insight.timestamp).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
