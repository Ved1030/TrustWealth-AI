"use client";

import { motion } from "framer-motion";
import { Droplets, AlertTriangle } from "lucide-react";
import type { LiquidityData } from "@/types/risk";

interface Props {
  data: LiquidityData | null;
  loading: boolean;
}

export default function LiquidityStressAnalyzer({ data, loading }: Props) {
  if (loading) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="animate-pulse space-y-3">
          <div className="h-6 w-48 bg-deep rounded" />
          <div className="h-4 w-56 bg-deep rounded" />
          <div className="space-y-2 mt-4">
            {[...Array(4)].map((_, i) => <div key={i} className="h-10 bg-deep rounded-lg" />)}
          </div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center">
        <Droplets className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">Liquidity data unavailable</p>
      </div>
    );
  }

  const liq = data.portfolio_liquidity;
  const lowLiqHoldings = Object.entries(data.holdings)
    .filter(([_, h]) => h.liquidity_score < 30)
    .sort(([, a], [, b]) => a.liquidity_score - b.liquidity_score);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-blue-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-500/20 border border-blue-500/20 flex items-center justify-center">
            <Droplets className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Liquidity Stress Analyzer</h3>
            <p className="text-xs text-muted-foreground">Exit difficulty & liquidity risk assessment</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-deep border border-border/50">
            <span className={`text-3xl font-bold font-mono ${liq > 60 ? "text-emerald-400" : liq > 30 ? "text-amber-400" : "text-red-400"}`}>
              {liq}
            </span>
            <span className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider">Liquidity Score</span>
            <div className="w-full h-1.5 rounded-full bg-deep mt-2 overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ background: liq > 60 ? "var(--emerald)" : liq > 30 ? "var(--amber)" : "var(--red)" }}
                initial={{ width: 0 }}
                animate={{ width: `${liq}%` }}
                transition={{ duration: 1, ease: "easeOut" }}
              />
            </div>
          </div>
          <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-deep border border-border/50">
            <span className={`text-3xl font-bold font-mono ${lowLiqHoldings.length > 0 ? "text-red-400" : "text-emerald-400"}`}>
              {lowLiqHoldings.length}
            </span>
            <span className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider">Low Volume Assets</span>
          </div>
        </div>

        {lowLiqHoldings.length > 0 && (
          <div className="p-3 rounded-xl bg-red-500/5 border border-red-500/20 mb-3">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
              <span className="text-xs font-semibold text-red-400">Slippage Danger</span>
            </div>
            <div className="space-y-1.5">
              {lowLiqHoldings.map(([sym, h]) => (
                <div key={sym} className="flex items-center justify-between px-2 py-1 rounded bg-red-500/5">
                  <span className="text-xs text-foreground font-medium">{sym}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-muted-foreground">₹{h.avg_traded_value_cr}Cr</span>
                    <span className="text-[10px] font-mono font-bold text-red-400">{h.liquidity_score}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          {Object.entries(data.holdings).slice(0, 6).map(([sym, h]) => (
            <div key={sym} className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-deep/50 border border-border/30">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: h.liquidity_score > 60 ? "var(--emerald)" : h.liquidity_score > 30 ? "var(--amber)" : "var(--red)" }} />
                <span className="text-xs text-foreground font-medium">{sym}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[10px] text-muted-foreground">{h.avg_traded_value_cr}Cr</span>
                <span className="text-[10px] font-mono font-bold" style={{ color: h.liquidity_score > 60 ? "var(--emerald)" : h.liquidity_score > 30 ? "var(--amber)" : "var(--red)" }}>
                  {h.liquidity_score}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
