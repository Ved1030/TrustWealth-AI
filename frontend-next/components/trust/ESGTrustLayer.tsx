"use client";

import { motion } from "framer-motion";
import { Leaf, Users, Scale, Globe, Sparkles } from "lucide-react";
import type { ESGScore } from "@/types/trust";

export function ESGTrustLayer({ data }: { data: ESGScore }) {
  const items = [
    { label: "Environment", value: data.environment, icon: Leaf },
    { label: "Social", value: data.social, icon: Users },
    { label: "Governance", value: data.governance, icon: Scale },
    { label: "Sustainability", value: data.sustainability, icon: Globe },
  ];
  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center gap-2 mb-4">
        <Sparkles size={14} className="text-primary" />
        <h3 className="text-sm font-bold text-foreground">ESG & Ethical Trust Layer</h3>
      </div>
      <div className="flex items-center justify-center mb-4">
        <div className="text-center">
          <motion.p
            key={data.overall}
            initial={{ scale: 0.8 }}
            animate={{ scale: 1 }}
            className="text-4xl font-bold font-mono"
            style={{ color: data.overall >= 70 ? "var(--success)" : data.overall >= 40 ? "var(--warning)" : "var(--danger)" }}
          >
            {data.overall}
          </motion.p>
          <p className="text-[9px] text-muted-foreground font-mono">/100 ESG Score</p>
        </div>
      </div>
      <div className="space-y-2.5">
        {items.map((item, i) => (
          <motion.div
            key={`${item.label}-${i}`}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
          >
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="flex items-center gap-1.5 text-muted-foreground"><item.icon size={11} className="text-primary" />{item.label}</span>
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
