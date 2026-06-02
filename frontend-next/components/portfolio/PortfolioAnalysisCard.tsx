"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  Brain, Shield, TrendingUp, TrendingDown, AlertTriangle,
  Lightbulb, CheckCircle2, Target, HelpCircle,
  BarChart3, Activity, Database,
} from "lucide-react";
import type { PortfolioAnalysisResult } from "@/types/portfolio";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { ScoreBreakdownModal } from "./ScoreBreakdownModal";

interface PortfolioAnalysisCardProps {
  analysis: PortfolioAnalysisResult;
  loading?: boolean;
}

export function PortfolioAnalysisCard({ analysis, loading }: PortfolioAnalysisCardProps) {
  const [showBreakdown, setShowBreakdown] = useState(false);

  if (loading) {
    return (
      <div className="rounded-2xl border border-border glass p-6 space-y-4">
        <div className="h-5 w-40 bg-border rounded animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2 p-4">
              <div className="w-16 h-16 rounded-full bg-border animate-pulse" />
              <div className="h-3 w-16 bg-border rounded animate-pulse" />
              <div className="h-2 w-12 bg-border rounded animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const hasValidScores = analysis.risk_score !== null || analysis.trust_score !== null ||
    analysis.diversification_score !== null || analysis.health_score !== null;

  if (!hasValidScores) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-border glass p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Database size={16} className="text-muted-foreground" />
          <h3 className="text-sm font-bold text-foreground">AI Portfolio Analysis</h3>
        </div>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <Database size={32} className="text-muted-foreground/30 mb-3" />
          <p className="text-sm font-semibold text-muted-foreground">Analysis unavailable</p>
          <p className="text-[11px] text-muted-foreground/60 mt-1 max-w-sm">
            {analysis.status === "insufficient_data"
              ? "Market data could not be fetched for one or more holdings. Ensure stock symbols are valid and traded on NSE/BSE."
              : "Unable to compute portfolio analysis. Try re-uploading your holdings."}
          </p>
        </div>
        {analysis.weaknesses?.length > 0 && (
          <div className="space-y-1">
            <span className="text-[10px] font-semibold text-warning uppercase tracking-wider">Issues</span>
            {analysis.weaknesses.slice(0, 3).map((w, i) => (
              <p key={i} className="text-[11px] text-foreground/80 leading-relaxed">• {w}</p>
            ))}
          </div>
        )}
      </motion.div>
    );
  }

  const scores = [
    { label: "Risk", value: analysis.risk_score !== null ? 100 - analysis.risk_score : 0, max: 100, color: "var(--danger)", bg: "bg-danger/5", border: "border-danger/10", raw: analysis.risk_score },
    { label: "Trust", value: analysis.trust_score ?? 0, max: 100, color: "var(--primary)", bg: "bg-primary/5", border: "border-primary/10", raw: analysis.trust_score },
    { label: "Health", value: analysis.health_score ?? 0, max: 100, color: "var(--success)", bg: "bg-success/5", border: "border-success/10", raw: analysis.health_score },
    { label: "Diversification", value: analysis.diversification_score ?? 0, max: 100, color: "var(--purple)", bg: "bg-purple/5", border: "border-purple/10", raw: analysis.diversification_score },
    { label: "Crash Risk", value: analysis.crash_risk !== null ? 100 - analysis.crash_risk : 0, max: 100, color: "var(--warning)", bg: "bg-warning/5", border: "border-warning/10", raw: analysis.crash_risk ?? analysis.crash_probability },
  ];

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-2xl border border-border glass p-6 space-y-6"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain size={16} className="text-primary" />
            <h3 className="text-sm font-bold text-foreground">AI Portfolio Analysis</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowBreakdown(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.03] border border-border hover:bg-white/[0.06] text-muted-foreground hover:text-foreground transition-all"
            >
              <HelpCircle size={10} />
              <span className="text-[10px] font-semibold">How calculated?</span>
            </button>
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-primary/5 border border-primary/10">
              <Target size={10} className="text-primary" />
              <span className="text-[10px] font-semibold text-primary font-mono">
                {analysis.ai_confidence}% confidence
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {scores.map((s, i) => (
            <div key={`${s.label}-${i}`} className={`flex flex-col items-center gap-2 p-3 rounded-xl ${s.bg} ${s.border} border`}>
              <ProgressRing value={s.value} size={56} strokeWidth={4} color={s.color} />
              <span className="text-[10px] font-medium text-muted-foreground">{s.label}</span>
              <span className="text-xs font-bold text-foreground font-mono">{s.raw}</span>
            </div>
          ))}
        </div>

        {/* Portfolio Analytics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {analysis.portfolio_beta != null && (
            <div className="rounded-xl bg-white/[0.02] border border-border p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Activity size={10} className="text-primary" />
                <span className="text-[9px] font-semibold text-muted-foreground uppercase">Portfolio Beta</span>
              </div>
              <p className="text-sm font-bold font-mono text-foreground">{analysis.portfolio_beta.toFixed(2)}</p>
            </div>
          )}
          {analysis.portfolio_volatility != null && (
            <div className="rounded-xl bg-white/[0.02] border border-border p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <BarChart3 size={10} className="text-warning" />
                <span className="text-[9px] font-semibold text-muted-foreground uppercase">Volatility</span>
              </div>
              <p className="text-sm font-bold font-mono text-foreground">{analysis.portfolio_volatility.toFixed(1)}%</p>
            </div>
          )}
          {analysis.sharpe_ratio != null && (
            <div className="rounded-xl bg-white/[0.02] border border-border p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <TrendingUp size={10} className="text-success" />
                <span className="text-[9px] font-semibold text-muted-foreground uppercase">Sharpe Ratio</span>
              </div>
              <p className="text-sm font-bold font-mono text-foreground">{analysis.sharpe_ratio.toFixed(2)}</p>
            </div>
          )}
          {analysis.expected_return != null && (
            <div className="rounded-xl bg-white/[0.02] border border-border p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <TrendingDown size={10} className="text-primary" />
                <span className="text-[9px] font-semibold text-muted-foreground uppercase">Expected Return</span>
              </div>
              <p className="text-sm font-bold font-mono text-foreground">{analysis.expected_return.toFixed(1)}%</p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 size={11} className="text-success" />
              <span className="text-[10px] font-semibold text-success uppercase tracking-wider">Strengths</span>
            </div>
            <div className="space-y-1">
              {analysis.strengths.slice(0, 3).map((s, i) => (
                <p key={i} className="text-[11px] text-foreground/80 leading-relaxed">• {s}</p>
              ))}
              {analysis.strengths.length === 0 && (
                <p className="text-[11px] text-muted-foreground italic">No significant strengths identified</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <AlertTriangle size={11} className="text-warning" />
              <span className="text-[10px] font-semibold text-warning uppercase tracking-wider">Weaknesses</span>
            </div>
            <div className="space-y-1">
              {analysis.weaknesses.slice(0, 3).map((w, i) => (
                <p key={i} className="text-[11px] text-foreground/80 leading-relaxed">• {w}</p>
              ))}
              {analysis.weaknesses.length === 0 && (
                <p className="text-[11px] text-muted-foreground italic">No significant weaknesses detected</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <Lightbulb size={11} className="text-primary" />
              <span className="text-[10px] font-semibold text-primary uppercase tracking-wider">Recommendations</span>
            </div>
            <div className="space-y-1">
              {analysis.recommendations.slice(0, 3).map((r, i) => (
                <p key={i} className="text-[11px] text-foreground/80 leading-relaxed">• {r}</p>
              ))}
            </div>
          </div>
        </div>
      </motion.div>

      <ScoreBreakdownModal
        open={showBreakdown}
        onClose={() => setShowBreakdown(false)}
        analysis={analysis}
      />
    </>
  );
}
