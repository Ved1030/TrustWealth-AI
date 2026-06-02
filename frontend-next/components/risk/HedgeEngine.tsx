"use client";

import { motion } from "framer-motion";
import { Shield, AlertTriangle, ArrowLeftRight, GripHorizontal } from "lucide-react";
import type { HedgeItem } from "@/types/risk";

interface Props {
  data: HedgeItem[] | null;
  loading: boolean;
}

export default function HedgeEngine({ data, loading }: Props) {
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
        <p className="text-sm text-muted-foreground">Hedge recommendations unavailable</p>
      </div>
    );
  }

  const priorityColor = (p: string) => {
    switch (p) {
      case "high": return "text-red-400";
      case "medium": return "text-amber-400";
      default: return "text-emerald-400";
    }
  };

  const priorityBg = (p: string) => {
    switch (p) {
      case "high": return "bg-red-500/10 border-red-500/20";
      case "medium": return "bg-amber-500/10 border-amber-500/20";
      default: return "bg-emerald-500/10 border-emerald-500/20";
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.5 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 border border-emerald-500/20 flex items-center justify-center">
            <Shield className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">AI Hedge Recommendation Engine</h3>
            <p className="text-xs text-muted-foreground">Defensive actions & risk reduction strategies</p>
          </div>
        </div>

        <div className="space-y-2">
          {data.map((item, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className={`p-3 rounded-xl border ${priorityBg(item.priority)}`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <div className="w-6 h-6 rounded-lg bg-deep border border-border/50 flex items-center justify-center shrink-0 mt-0.5">
                    {item.priority === "high" ? (
                      <AlertTriangle className="w-3 h-3 text-red-400" />
                    ) : (
                      <ArrowLeftRight className="w-3 h-3 text-amber-400" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-foreground">{item.strategy}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5 leading-relaxed">{item.detail}</p>
                  </div>
                </div>
                <span className={`text-[9px] font-bold font-mono uppercase px-1.5 py-0.5 rounded ${priorityBg(item.priority)} ${priorityColor(item.priority)}`}>
                  {item.priority}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
