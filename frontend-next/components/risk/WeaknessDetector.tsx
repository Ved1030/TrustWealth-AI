"use client";

import { motion } from "framer-motion";
import { AlertTriangle, Shield, TrendingDown, Layers, Gauge, Droplets } from "lucide-react";
import type { WeaknessItem } from "@/types/risk";

interface Props {
  data: WeaknessItem[] | null;
  loading: boolean;
}

const severityIcon = (severity: string) => {
  switch (severity) {
    case "high": return AlertTriangle;
    case "medium": return TrendingDown;
    default: return Gauge;
  }
};

const severityColor = (severity: string) => {
  switch (severity) {
    case "high": return { text: "text-red-400", bg: "bg-red-500/10 border-red-500/20", icon: "text-red-400" };
    case "medium": return { text: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/20", icon: "text-amber-400" };
    default: return { text: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20", icon: "text-emerald-400" };
  }
};

export default function WeaknessDetector({ data, loading }: Props) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-6 w-48 bg-deep rounded" />
          <div className="h-4 w-56 bg-deep rounded" />
          <div className="space-y-2 mt-4">
            {[...Array(3)].map((_, i) => <div key={i} className="h-16 bg-deep rounded-xl" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <Shield className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">No weaknesses detected</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.65 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-red-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500/20 to-amber-500/20 border border-red-500/20 flex items-center justify-center">
              <Layers className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Portfolio Weakness Detector</h3>
              <p className="text-xs text-muted-foreground">Vulnerability & fragility analysis</p>
            </div>
          </div>
          <span className="text-xs font-bold font-mono text-red-400">{data.length} issues</span>
        </div>

        <div className="space-y-2">
          {data.map((item, i) => {
            const Icon = severityIcon(item.severity);
            const colors = severityColor(item.severity);
            return (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                className={`p-3 rounded-xl border ${colors.bg}`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-lg bg-deep border border-border/50 flex items-center justify-center shrink-0 mt-0.5">
                    <Icon className={`w-3 h-3 ${colors.icon}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-foreground">{item.type}</p>
                      <span className={`text-[9px] font-bold font-mono uppercase px-1.5 py-0.5 rounded ${colors.bg} ${colors.text}`}>
                        {item.severity}
                      </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-0.5 leading-relaxed">{item.detail}</p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}
