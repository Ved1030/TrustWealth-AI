"use client";

import { motion, AnimatePresence } from "framer-motion";
import { X, HelpCircle } from "lucide-react";
import type { PortfolioAnalysisResult, ScoreBreakdownItem } from "@/types/portfolio";

interface ScoreBreakdownModalProps {
  open: boolean;
  onClose: () => void;
  analysis: PortfolioAnalysisResult | null;
}

function BreakdownSection({
  title,
  score,
  maxScore,
  items,
  color,
}: {
  title: string;
  score: number;
  maxScore: number;
  items: Record<string, ScoreBreakdownItem>;
  color: string;
}) {
  return (
    <div className="rounded-xl border border-border bg-card/60 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-xs font-bold text-foreground">{title}</h4>
        <span className="text-sm font-bold font-mono" style={{ color }}>
          {score}/{maxScore}
        </span>
      </div>
      <div className="space-y-2">
        {Object.entries(items).map(([key, item]) => (
          <div key={key} className="space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium text-muted-foreground capitalize">
                {key.replace(/_/g, " ")}
              </span>
              <span className="text-[10px] font-mono text-foreground">
                {item.score ?? item.value} <span className="text-muted-foreground">× {item.weight}%</span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 h-1.5 rounded-full bg-white/5">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${(item.score ?? item.value)}%`,
                    backgroundColor: color,
                  }}
                />
              </div>
              <span className="text-[9px] font-mono text-muted-foreground w-8 text-right">
                {item.contribution.toFixed(0)}
              </span>
            </div>
          </div>
        ))}
      </div>
      <div className="pt-2 border-t border-border/50">
        <div className="flex items-center justify-between text-[10px]">
          <span className="font-semibold text-muted-foreground">Final {title}</span>
          <span className="font-bold font-mono text-foreground">
            {Object.values(items).reduce((s, i) => s + i.contribution, 0).toFixed(0)} / {maxScore}
          </span>
        </div>
      </div>
    </div>
  );
}

export function ScoreBreakdownModal({ open, onClose, analysis }: ScoreBreakdownModalProps) {
  if (!analysis) return null;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto bg-card border border-border rounded-2xl shadow-2xl shadow-black/40 p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <HelpCircle size={14} className="text-primary" />
                <h3 className="text-sm font-bold text-foreground">How was this score calculated?</h3>
              </div>
              <button
                onClick={onClose}
                className="w-7 h-7 rounded-lg hover:bg-white/5 text-muted hover:text-foreground transition-all flex items-center justify-center"
              >
                <X size={13} />
              </button>
            </div>

            <p className="text-[10px] text-muted-foreground leading-relaxed">
              Every score is derived from real portfolio and market data. No random values or placeholders.
            </p>

            {analysis.risk_breakdown && analysis.risk_score !== null && (
              <BreakdownSection
                title="Risk Score"
                score={analysis.risk_score}
                maxScore={100}
                items={analysis.risk_breakdown}
                color="var(--danger)"
              />
            )}

            {analysis.trust_breakdown && analysis.trust_score !== null && (
              <BreakdownSection
                title="Trust Score"
                score={analysis.trust_score}
                maxScore={100}
                items={analysis.trust_breakdown}
                color="var(--primary)"
              />
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-card/60 p-3">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase mb-1">Diversification</p>
                <p className="text-lg font-bold text-purple font-mono">{analysis.diversification_score ?? "N/A"}</p>
                <p className="text-[9px] text-muted-foreground">
                  HHI-based: {analysis.holdings_data?.length || analysis.holdings_analyzed} holdings
                  {analysis.sector_allocation && `, ${Object.keys(analysis.sector_allocation).length} sectors`}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card/60 p-3">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase mb-1">Crash Risk</p>
                <p className="text-lg font-bold text-warning font-mono">{analysis.crash_risk ?? "N/A"}</p>
                <p className="text-[9px] text-muted-foreground">
                  Volatility + Beta + Debt + Concentration
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-card/60 p-3">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase mb-1">Health Score</p>
                <p className="text-lg font-bold text-success font-mono">{analysis.health_score ?? "N/A"}</p>
                <p className="text-[9px] text-muted-foreground">ROE · Debt Quality · Revenue Growth</p>
              </div>
              <div className="rounded-xl border border-border bg-card/60 p-3">
                <p className="text-[10px] font-semibold text-muted-foreground uppercase mb-1">Portfolio Beta</p>
                <p className="text-lg font-bold text-foreground font-mono">
                  {analysis.portfolio_beta != null ? analysis.portfolio_beta.toFixed(2) : "N/A"}
                </p>
                <p className="text-[9px] text-muted-foreground">
                  {analysis.portfolio_volatility != null ? `Vol: ${analysis.portfolio_volatility.toFixed(1)}%` : ""}
                  {analysis.sharpe_ratio != null ? ` · Sharpe: ${analysis.sharpe_ratio.toFixed(2)}` : ""}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
