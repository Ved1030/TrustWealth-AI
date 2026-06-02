"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { clsx } from "clsx";
import { Sliders, RefreshCw, TrendingUp, Target, Calendar, Percent, Gauge, Wallet, ArrowRight } from "lucide-react";
import { apiRunWhatIf } from "@/services/goal";

function formatCurrency(n: number): string {
  return "₹" + n.toLocaleString("en-IN", { maximumFractionDigits: 0 });
}

function getScoreColor(score: number): string {
  if (score >= 80) return "text-success";
  if (score >= 50) return "text-warning";
  return "text-danger";
}

interface Props {
  goalId: string;
  userId: string;
  currentSip?: number;
  currentTarget?: number;
  currentDate?: string;
  currentReturn?: number;
  currentProb?: number;
}

export function WhatIfSimulator({ goalId, userId, currentSip = 0, currentTarget = 0, currentDate = "", currentReturn = 10, currentProb = 0 }: Props) {
  const [sip, setSip] = useState(currentSip);
  const [target, setTarget] = useState(currentTarget);
  const [targetDate, setTargetDate] = useState(currentDate);
  const [expectedReturn, setExpectedReturn] = useState(currentReturn);
  const [inflation, setInflation] = useState(6);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [hasChanged, setHasChanged] = useState(false);

  const handleSimulate = async () => {
    setLoading(true);
    setHasChanged(true);
    try {
      const res = await apiRunWhatIf(goalId, userId, {
        monthly_sip: sip,
        target_amount: target,
        target_date: targetDate,
      });
      setResult(res);
    } catch {
      setResult(null);
    }
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
        <Sliders size={12} className="text-primary" />
        <span>Adjust any variable below and click &quot;Simulate&quot; to see the impact</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <div className="p-3 rounded-xl border border-border bg-white/[0.02]">
          <label className="text-[10px] font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5 mb-2">
            <Wallet size={11} /> Monthly SIP
          </label>
          <input type="range" min={0} max={Math.max(currentSip * 3, 100000)} step={500} value={sip}
            onChange={e => setSip(Number(e.target.value))}
            className="w-full accent-primary" />
          <div className="flex items-center justify-between text-[10px] mt-1">
            <span className="text-muted-foreground">{formatCurrency(0)}</span>
            <span className="text-foreground font-semibold font-mono">{formatCurrency(sip)}</span>
            <span className="text-muted-foreground">{formatCurrency(Math.max(currentSip * 3, 100000))}</span>
          </div>
          {sip !== currentSip && (
            <p className={clsx("text-[9px] mt-1 font-semibold", sip > currentSip ? "text-success" : "text-danger")}>
              {sip > currentSip ? "+" : ""}{formatCurrency(sip - currentSip)}/mo vs current
            </p>
          )}
        </div>

        <div className="p-3 rounded-xl border border-border bg-white/[0.02]">
          <label className="text-[10px] font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5 mb-2">
            <Target size={11} /> Target Amount
          </label>
          <input type="range" min={Math.max(currentTarget * 0.1, 100000)} max={currentTarget * 3} step={100000} value={target}
            onChange={e => setTarget(Number(e.target.value))}
            className="w-full accent-primary" />
          <div className="flex items-center justify-between text-[10px] mt-1">
            <span className="text-muted-foreground">{formatCurrency(Math.max(currentTarget * 0.1, 100000))}</span>
            <span className="text-foreground font-semibold font-mono">{formatCurrency(target)}</span>
            <span className="text-muted-foreground">{formatCurrency(currentTarget * 3)}</span>
          </div>
        </div>

        <div className="p-3 rounded-xl border border-border bg-white/[0.02]">
          <label className="text-[10px] font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5 mb-2">
            <Calendar size={11} /> Target Date
          </label>
          <input type="date" value={targetDate}
            onChange={e => setTargetDate(e.target.value)}
            className="w-full h-9 px-3 rounded-lg bg-card border border-border text-xs text-foreground focus:border-primary/40 focus:outline-none transition-colors" />
          <p className="text-[9px] text-muted-foreground mt-1">Current: {currentDate || "N/A"}</p>
        </div>

        <div className="p-3 rounded-xl border border-border bg-white/[0.02]">
          <label className="text-[10px] font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5 mb-2">
            <Percent size={11} /> Expected Return
          </label>
          <input type="range" min={4} max={20} step={0.5} value={expectedReturn}
            onChange={e => setExpectedReturn(Number(e.target.value))}
            className="w-full accent-primary" />
          <div className="flex items-center justify-between text-[10px] mt-1">
            <span className="text-muted-foreground">4%</span>
            <span className="text-foreground font-semibold font-mono">{expectedReturn.toFixed(1)}%</span>
            <span className="text-muted-foreground">20%</span>
          </div>
        </div>

        <div className="p-3 rounded-xl border border-border bg-white/[0.02]">
          <label className="text-[10px] font-semibold text-muted uppercase tracking-wider flex items-center gap-1.5 mb-2">
            <TrendingUp size={11} /> Inflation Rate
          </label>
          <input type="range" min={2} max={12} step={0.5} value={inflation}
            onChange={e => setInflation(Number(e.target.value))}
            className="w-full accent-primary" />
          <div className="flex items-center justify-between text-[10px] mt-1">
            <span className="text-muted-foreground">2%</span>
            <span className="text-foreground font-semibold font-mono">{inflation.toFixed(1)}%</span>
            <span className="text-muted-foreground">12%</span>
          </div>
        </div>

        <div className="p-3 rounded-xl border border-border bg-white/[0.02] flex flex-col justify-center">
          <label className="text-[10px] font-semibold text-muted uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Gauge size={11} /> Current Probability
          </label>
          <p className={clsx("text-2xl font-bold font-mono", getScoreColor(currentProb))}>
            {Math.round(currentProb)}%
          </p>
          <p className="text-[10px] text-muted-foreground mt-0.5">Baseline before changes</p>
        </div>
      </div>

      <div className="flex justify-center">
        <button onClick={handleSimulate} disabled={loading}
          className="h-10 px-6 rounded-xl bg-gradient-to-r from-primary to-success text-primary-foreground text-sm font-semibold hover:shadow-[0_0_20px_rgba(0,255,136,0.3)] transition-all flex items-center gap-2 disabled:opacity-50">
          {loading ? <RefreshCw size={14} className="animate-spin" /> : <Sliders size={14} />}
          {loading ? "Simulating..." : "Run What-If Simulation"}
        </button>
      </div>

      {hasChanged && result && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border border-primary/20 bg-primary/5 p-4">
          <h4 className="text-xs font-bold text-foreground flex items-center gap-2 mb-3">
            <ArrowRight size={12} className="text-primary" /> Before vs After
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-2.5 rounded-lg bg-white/[0.02] border border-border/50">
              <p className="text-[9px] text-muted-foreground">Projected Corpus</p>
              <p className="text-xs font-bold text-foreground font-mono mt-0.5">
                {formatCurrency(result?.projected_corpus ?? 0)}
              </p>
            </div>
            <div className="p-2.5 rounded-lg bg-white/[0.02] border border-border/50">
              <p className="text-[9px] text-muted-foreground">Success Probability</p>
              <p className={clsx("text-xs font-bold font-mono mt-0.5", getScoreColor(result?.success_probability ?? 0))}>
                {Math.round(result?.success_probability ?? 0)}%
              </p>
            </div>
            <div className="p-2.5 rounded-lg bg-white/[0.02] border border-border/50">
              <p className="text-[9px] text-muted-foreground">Years to Goal</p>
              <p className="text-xs font-bold text-foreground font-mono mt-0.5">
                {result?.years_to_goal ?? 0} yrs
              </p>
            </div>
            <div className="p-2.5 rounded-lg bg-white/[0.02] border border-border/50">
              <p className="text-[9px] text-muted-foreground">Inflation Adj. Target</p>
              <p className={clsx("text-xs font-bold font-mono mt-0.5", (result?.inflation_adjusted_target ?? 0) > (result?.target_amount ?? 0) ? "text-warning" : "text-success")}>
                {formatCurrency(result?.inflation_adjusted_target ?? 0)}
              </p>
            </div>
          </div>
        </motion.div>
      )}

      {hasChanged && !result && !loading && (
        <div className="rounded-xl border border-warning/20 bg-warning/5 p-3 text-center">
          <p className="text-[10px] text-warning font-semibold">Could not compute simulation. Try different values or check the API.</p>
        </div>
      )}
    </div>
  );
}
