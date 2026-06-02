"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { TrendingDown, AlertTriangle, Clock, DollarSign, Gauge } from "lucide-react";
import { postDrawdown } from "@/services/risk";
import type { ExposureData } from "@/types/risk";

interface Props {
  exposure: ExposureData | null;
}

const SCENARIOS = [
  { id: "nifty_crash", label: "NIFTY -10%", icon: TrendingDown, color: "text-red-400", border: "border-red-500/30" },
  { id: "banking_crash", label: "Banking Crash", icon: TrendingDown, color: "text-amber-400", border: "border-amber-500/30" },
  { id: "recession", label: "Recession", icon: TrendingDown, color: "text-purple-400", border: "border-purple-500/30" },
  { id: "oil_crisis", label: "Oil Crisis", icon: TrendingDown, color: "text-cyan-400", border: "border-cyan-500/30" },
  { id: "rate_hike", label: "Fed Rate Hikes", icon: TrendingDown, color: "text-pink-400", border: "border-pink-500/30" },
  { id: "tech_collapse", label: "Tech Collapse", icon: TrendingDown, color: "text-emerald-400", border: "border-emerald-500/30" },
  { id: "war_event", label: "War Scenario", icon: TrendingDown, color: "text-red-500", border: "border-red-600/30" },
];

export default function DrawdownSimulator({ exposure }: Props) {
  const [selected, setSelected] = useState("nifty_crash");
  const [result, setResult] = useState<{ expected_loss: number; severity: string; current_drawdown: number; max_drawdown: number } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    postDrawdown(selected)
      .then(setResult)
      .catch(() => setResult(null))
      .finally(() => setLoading(false));
  }, [selected]);

  const worstHolding = exposure?.holdings
    ?.sort((a, b) => b.weight - a.weight)
    ?.slice(0, 3) || [];

  const recoveryEstimate = result ? Math.round(result.expected_loss * 1.5) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
      className="relative overflow-hidden rounded-2xl border border-border bg-card"
    >
      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-purple-500/30 to-transparent" />
      <div className="p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500/20 to-cyan-500/20 border border-purple-500/20 flex items-center justify-center">
            <TrendingDown className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <h3 className="text-base font-bold text-foreground">Drawdown Simulator</h3>
            <p className="text-xs text-muted-foreground">Simulate portfolio impact under crisis scenarios</p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mb-5">
          {SCENARIOS.map((s) => {
            const Icon = s.icon;
            const isActive = selected === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSelected(s.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 border ${
                  isActive
                    ? `${s.border} ${s.color} bg-card`
                    : "border-border text-muted-foreground hover:border-border/80 hover:text-foreground bg-deep"
                }`}
              >
                <Icon className="w-3 h-3" />
                {s.label}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {loading ? (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="animate-pulse space-y-3">
              <div className="h-24 bg-deep rounded-xl" />
            </motion.div>
          ) : result ? (
            <motion.div key="result" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-deep border border-border/50">
                  <span className="text-3xl font-bold font-mono text-red-400">-{result.expected_loss}%</span>
                  <span className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider">Expected Loss</span>
                </div>
                <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-deep border border-border/50">
                  <span className={`text-3xl font-bold font-mono ${result.severity === "high" ? "text-red-400" : result.severity === "medium" ? "text-amber-400" : "text-emerald-400"}`}>
                    {result.severity.toUpperCase()}
                  </span>
                  <span className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider">Severity</span>
                </div>
                <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-deep border border-border/50">
                  <span className="text-3xl font-bold font-mono text-amber-400">{recoveryEstimate}d</span>
                  <span className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider">Recovery Est.</span>
                </div>
                <div className="flex flex-col items-center justify-center p-4 rounded-xl bg-deep border border-border/50">
                  <span className="text-3xl font-bold font-mono" style={{ color: result.current_drawdown > 15 ? "var(--red)" : "var(--amber)" }}>
                    {result.current_drawdown}%
                  </span>
                  <span className="text-[10px] text-muted-foreground mt-1 uppercase tracking-wider">Current DD</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-deep border border-border/50">
                <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Worst Affected Holdings</h4>
                <div className="space-y-1.5">
                  {worstHolding.map((h, i) => (
                    <div key={i} className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-card/50 border border-border/30">
                      <span className="text-xs text-foreground font-medium">{h.symbol}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-[10px] text-muted-foreground">{h.sector}</span>
                        <span className="text-xs font-mono font-bold text-red-400">{h.weight}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
