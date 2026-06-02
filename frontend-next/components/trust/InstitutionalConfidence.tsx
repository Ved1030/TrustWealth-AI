"use client";

import { motion } from "framer-motion";
import { TrendingUp, TrendingDown, Building2, Users, Wallet } from "lucide-react";
import type { InstitutionalData } from "@/types/trust";

export function InstitutionalConfidence({ data }: { data: InstitutionalData }) {
  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center gap-2 mb-4">
        <Building2 size={14} className="text-primary" />
        <h3 className="text-sm font-bold text-foreground">Institutional Confidence Tracker</h3>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[
          { label: "FII Activity", value: data.fiiActivity, icon: TrendingUp, up: data.fiiActivity >= 0 },
          { label: "DII Activity", value: data.diiActivity, icon: TrendingDown, up: data.diiActivity >= 0 },
          { label: "Promoter Holding", value: data.promoterHoldingChange, icon: Users, up: data.promoterHoldingChange >= 0, suffix: "%" },
          { label: "Inst. Accumulation", value: data.institutionalAccumulation, icon: Building2, up: data.institutionalAccumulation >= 0, suffix: "%" },
          { label: "Smart Money", value: data.smartMoneyConfidence, icon: Wallet, up: data.smartMoneyConfidence >= 50, suffix: "%" },
        ].map((item, i) => (
          <motion.div
            key={`${item.label}-${i}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="rounded-xl border border-border/60 bg-white/[0.02] p-3"
          >
            <span className="text-[9px] font-mono uppercase tracking-wider text-muted-foreground">{item.label}</span>
            <div className="flex items-center gap-1 mt-1">
              <span className={`text-lg font-bold font-mono ${item.up ? "text-success" : "text-danger"}`}>
                {item.value > 0 ? "+" : ""}{item.value}{item.suffix || ""}
              </span>
              <item.icon size={14} className={item.up ? "text-success" : "text-danger"} />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
