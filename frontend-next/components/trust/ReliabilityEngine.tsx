"use client";

import { motion } from "framer-motion";
import { Clock, TrendingUp, Activity, ShieldCheck, BarChart3 } from "lucide-react";
import type { ReliabilityScore } from "@/types/trust";

export function ReliabilityEngine({ data }: { data: ReliabilityScore }) {
  const items = [
    { label: "5-Year Consistency", value: data.fiveYearConsistency, icon: Clock },
    { label: "Earnings Stability", value: data.earningsStability, icon: TrendingUp },
    { label: "Dividend Consistency", value: data.dividendConsistency, icon: Activity },
    { label: "Business Survivability", value: data.businessSurvivability, icon: ShieldCheck },
    { label: "Long-Term Strength", value: data.longTermStrength, icon: BarChart3 },
  ];
  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center gap-2 mb-4">
        <ShieldCheck size={14} className="text-primary" />
        <h3 className="text-sm font-bold text-foreground">Long-Term Reliability Engine</h3>
      </div>
      <div className="space-y-3">
        {items.map((item, i) => (
          <motion.div
            key={`${item.label}-${i}`}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="flex items-center gap-1.5 text-muted-foreground">
                <item.icon size={11} className="text-primary" />
                {item.label}
              </span>
              <span className="font-mono font-bold text-foreground">{item.value}/100</span>
            </div>
            <div className="h-1.5 bg-border rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${item.value}%` }}
                transition={{ duration: 0.8, delay: i * 0.06 }}
                className="h-full rounded-full"
                style={{ background: item.value >= 70 ? "var(--success)" : item.value >= 40 ? "var(--warning)" : "var(--danger)" }}
              />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
