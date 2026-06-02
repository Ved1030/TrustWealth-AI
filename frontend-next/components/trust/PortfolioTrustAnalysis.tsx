"use client";

import { motion } from "framer-motion";
import { Briefcase, AlertTriangle, TrendingDown, Shield } from "lucide-react";
import type { PortfolioTrustAnalysis as PortfolioTrustType } from "@/types/trust";

export function PortfolioTrustAnalysis({ data }: { data: PortfolioTrustType }) {
  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center gap-2 mb-4">
        <Briefcase size={14} className="text-primary" />
        <h3 className="text-sm font-bold text-foreground">Portfolio Trust Analysis</h3>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        <div className="rounded-xl border border-border/60 bg-white/[0.02] p-4 text-center">
          <p className="text-[9px] font-mono uppercase tracking-wider text-muted-foreground mb-1">Portfolio Trust</p>
          <p className="text-3xl font-bold font-mono" style={{ color: data.overallScore >= 70 ? "var(--success)" : data.overallScore >= 40 ? "var(--warning)" : "var(--danger)" }}>{data.overallScore}/100</p>
        </div>
        <div className="rounded-xl border border-border/60 bg-white/[0.02] p-4 text-center">
          <p className="text-[9px] font-mono uppercase tracking-wider text-muted-foreground mb-1">Risky Exposure</p>
          <p className="text-3xl font-bold text-danger font-mono">{data.riskyExposure}%</p>
        </div>
        <div className="rounded-xl border border-border/60 bg-white/[0.02] p-4 text-center">
          <p className="text-[9px] font-mono uppercase tracking-wider text-muted-foreground mb-1">Concentration Risks</p>
          <p className="text-3xl font-bold text-warning font-mono">{data.concentrationRisks.length}</p>
        </div>
      </div>
      {data.weakestHoldings.length > 0 && (
        <div>
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground mb-2">Weakest Holdings</p>
          <div className="space-y-1.5">
            {data.weakestHoldings.map((h, i) => (
              <div key={`${h.symbol}-${i}`} className="flex items-center justify-between rounded-lg border border-border/40 bg-white/[0.01] px-3 py-2">
                <div className="flex items-center gap-2">
                  <TrendingDown size={12} className="text-danger" />
                  <span className="text-xs font-bold text-foreground font-mono">{h.symbol}</span>
                  <span className="text-[10px] text-muted-foreground">{h.issue}</span>
                </div>
                <span className="text-xs font-mono font-bold text-danger">{h.trustScore}/100</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
