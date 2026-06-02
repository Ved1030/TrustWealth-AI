"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Sliders, RotateCcw, Gauge, Shield, Activity } from "lucide-react";
import type { SimulationParams, SimulatedTrustScore } from "@/types/trust";

function simulate(params: SimulationParams): SimulatedTrustScore {
  const trustScore = Math.round(Math.min(100, Math.max(0,
    50
    - (params.debt / 200) * 15
    + (params.volatility < 20 ? 15 : params.volatility < 40 ? 5 : -15)
    + (params.earningsGrowth / 10) * 8
    + (params.promoterHoldings / 100) * 20
  )));
  const reliability = Math.round(Math.min(100, Math.max(0, trustScore * 0.85 + 10)));
  const riskLevel = trustScore >= 70 ? "Low" : trustScore >= 40 ? "Medium" : "High";
  return { trustScore, reliability, riskLevel };
}

export function TrustScoreSimulator() {
  const [params, setParams] = useState<SimulationParams>({ debt: 40, volatility: 25, earningsGrowth: 12, promoterHoldings: 55 });
  const [result, setResult] = useState(() => simulate(params));

  const update = (key: keyof SimulationParams, value: number) => {
    const next = { ...params, [key]: value };
    setParams(next);
    setResult(simulate(next));
  };

  const reset = () => {
    const def = { debt: 40, volatility: 25, earningsGrowth: 12, promoterHoldings: 55 };
    setParams(def);
    setResult(simulate(def));
  };

  return (
    <div className="rounded-2xl border border-border glass p-6">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sliders size={14} className="text-primary" />
          <h3 className="text-sm font-bold text-foreground">Trust Score Simulator</h3>
        </div>
        <button onClick={reset} className="flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground transition-colors">
          <RotateCcw size={10} /> Reset
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          {[
            { key: "debt" as const, label: "Debt Level", min: 0, max: 200, step: 5, value: params.debt, color: "var(--danger)" },
            { key: "volatility" as const, label: "Volatility", min: 5, max: 80, step: 1, value: params.volatility, color: "var(--warning)" },
            { key: "earningsGrowth" as const, label: "Earnings Growth (%)", min: -20, max: 50, step: 1, value: params.earningsGrowth, color: "var(--success)" },
            { key: "promoterHoldings" as const, label: "Promoter Holdings (%)", min: 0, max: 100, step: 1, value: params.promoterHoldings, color: "var(--primary)" },
          ].map(s => (
            <div key={s.key}>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-muted-foreground">{s.label}</span>
                <span className="font-mono font-bold text-foreground">{s.value}{s.key === "debt" ? "" : "%"}</span>
              </div>
              <input
                type="range" min={s.min} max={s.max} step={s.step} value={s.value}
                onChange={e => update(s.key, Number(e.target.value))}
                className="w-full h-1.5 bg-border rounded-full appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(0,229,255,0.5)]"
              />
            </div>
          ))}
        </div>
        <div className="rounded-xl border border-border/60 bg-white/[0.02] p-4 space-y-4">
          <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Gauge size={11} className="text-primary" /> Simulation Result
          </p>
          <div className="text-center">
            <motion.p
              key={result.trustScore}
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              className="text-5xl font-bold font-mono"
              style={{ color: result.trustScore >= 70 ? "var(--success)" : result.trustScore >= 40 ? "var(--warning)" : "var(--danger)" }}
            >
              {result.trustScore}
            </motion.p>
            <p className="text-[10px] text-muted-foreground font-mono mt-1">/100 Trust Score</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-border/40 bg-white/[0.01] p-3 text-center">
              <Shield size={12} className="mx-auto mb-1 text-primary" />
              <p className="text-[9px] text-muted-foreground">Reliability</p>
              <p className="text-lg font-bold text-foreground font-mono">{result.reliability}%</p>
            </div>
            <div className="rounded-lg border border-border/40 bg-white/[0.01] p-3 text-center">
              <Activity size={12} className="mx-auto mb-1 text-primary" />
              <p className="text-[9px] text-muted-foreground">Risk Level</p>
              <p className="text-lg font-bold font-mono" style={{ color: result.riskLevel === "Low" ? "var(--success)" : result.riskLevel === "Medium" ? "var(--warning)" : "var(--danger)" }}>{result.riskLevel}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
