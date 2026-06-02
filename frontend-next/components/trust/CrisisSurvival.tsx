"use client";

import { motion } from "framer-motion";
import { Shield, ShieldAlert, TrendingDown, Building2 } from "lucide-react";
import type { CrisisSurvival as CrisisSurvivalType } from "@/types/trust";

export function CrisisSurvival({ data }: { data: CrisisSurvivalType }) {
  const items = [
    { label: "Recession Survivability", value: data.recessionSurvivability, icon: Shield },
    { label: "Crash Resistance", value: data.crashResistance, icon: ShieldAlert },
    { label: "Bankruptcy Risk (inverted)", value: 100 - data.bankruptcyRisk, icon: TrendingDown },
    { label: "Financial Endurance", value: data.financialEndurance, icon: Building2 },
  ];
  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center gap-2 mb-4">
        <Shield size={14} className="text-primary" />
        <h3 className="text-sm font-bold text-foreground">Crisis Survival Intelligence</h3>
      </div>
      <div className="space-y-3">
        {items.map((item, i) => (
          <motion.div
            key={`${item.label}-${i}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="flex items-center gap-1.5 text-muted-foreground"><item.icon size={11} className="text-primary" />{item.label}</span>
              <span className="font-mono font-bold" style={{ color: item.value >= 70 ? "var(--success)" : item.value >= 40 ? "var(--warning)" : "var(--danger)" }}>{item.value}%</span>
            </div>
            <div className="h-2 bg-border rounded-full overflow-hidden">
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
