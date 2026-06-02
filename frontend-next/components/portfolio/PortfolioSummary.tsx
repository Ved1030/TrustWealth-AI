"use client";

import { motion } from "framer-motion";
import {
  TrendingUp, TrendingDown, Activity, Target, Brain, PieChart, BarChart3,
} from "lucide-react";
import type { PortfolioAnalysisResult } from "@/types/portfolio";

interface PortfolioSummaryProps {
  totalInvested: number;
  totalValue: number;
  totalPnl: number;
  holdingsCount: number;
  topHolding: string;
  analysis?: PortfolioAnalysisResult | null;
}

function betaLabel(beta: number | null): string {
  if (beta == null) return "—";
  if (beta < 0.8) return "Conservative";
  if (beta < 1.0) return "Low Volatility";
  if (beta < 1.2) return "Market Neutral";
  if (beta < 1.5) return "Aggressive";
  return "High Risk";
}

function sectorsFromAnalysis(analysis?: PortfolioAnalysisResult | null): number {
  if (!analysis?.sector_exposure) return 0;
  return Object.keys(analysis.sector_exposure).length;
}

export function PortfolioSummary({
  totalInvested,
  totalValue,
  totalPnl,
  holdingsCount,
  topHolding,
  analysis,
}: PortfolioSummaryProps) {
  const isProfitable = totalPnl >= 0;
  const returnPercent = totalInvested > 0 ? (totalPnl / totalInvested) * 100 : 0;
  const sectorCount = sectorsFromAnalysis(analysis);

  // Daily change — estimate from holdings_data if available
  let dailyChange: number | null = null;
  let dailyChangePct: number | null = null;
  if (analysis?.holdings_data && analysis.holdings_data.length > 0) {
    let totalCurrent = 0;
    let totalInvestedCalc = 0;
    for (const h of analysis.holdings_data) {
      totalCurrent += (h.value || 0);
      totalInvestedCalc += (h.invested || h.avg_price * h.quantity || 0);
    }
    if (totalInvestedCalc > 0) {
      dailyChange = totalCurrent - totalInvestedCalc;
      dailyChangePct = (dailyChange / totalInvestedCalc) * 100;
    }
  }

  const riskLabel = betaLabel(analysis?.portfolio_beta ?? null);

  const metrics = [
    {
      label: "Total Value",
      value: `₹${totalValue.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
      sub: dailyChange != null
        ? `${dailyChange >= 0 ? "+" : ""}${dailyChange.toLocaleString("en-IN", { minimumFractionDigits: 2 })} today`
        : undefined,
      subColor: dailyChange != null ? (dailyChange >= 0 ? "text-success" : "text-danger") : undefined,
      icon: Activity,
      color: "text-primary",
      bg: "bg-primary/5",
      border: "border-primary/10",
    },
    {
      label: "Total Invested",
      value: `₹${totalInvested.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
      icon: Target,
      color: "text-muted-foreground",
      bg: "bg-white/[0.02]",
      border: "border-border",
    },
    {
      label: "P&L",
      value: `${isProfitable ? "+" : ""}₹${totalPnl.toLocaleString("en-IN", { minimumFractionDigits: 2 })}`,
      sub: `${isProfitable ? "+" : ""}${returnPercent.toFixed(2)}%`,
      icon: isProfitable ? TrendingUp : TrendingDown,
      color: isProfitable ? "text-success" : "text-danger",
      bg: isProfitable ? "bg-success/5" : "bg-danger/5",
      border: isProfitable ? "border-success/10" : "border-danger/10",
    },
    {
      label: "Holdings",
      value: `${holdingsCount} stocks`,
      sub: sectorCount > 0 ? `${sectorCount} sectors` : undefined,
      icon: PieChart,
      color: "text-purple",
      bg: "bg-purple/5",
      border: "border-purple/10",
    },
    {
      label: "Portfolio Beta",
      value: analysis?.portfolio_beta != null ? analysis.portfolio_beta.toFixed(2) : "—",
      sub: analysis?.portfolio_beta != null ? riskLabel : undefined,
      icon: BarChart3,
      color: "text-primary",
      bg: "bg-primary/5",
      border: "border-primary/10",
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
      {metrics.map((m, i) => {
        const Icon = m.icon;
        return (
          <motion.div
            key={`${m.label}-${i}`}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className={`rounded-xl border ${m.border} ${m.bg} p-4 flex flex-col justify-between`}
          >
            <div className="flex items-center gap-2 mb-2">
              <Icon size={12} className={m.color} />
              <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
                {m.label}
              </span>
            </div>
            <div>
              <p className={`text-sm font-bold ${m.color} font-mono tracking-tight`}>
                {m.value}
              </p>
              {m.sub && (
                <p className={`text-[10px] font-mono mt-0.5 ${m.subColor || m.color}`}>
                  {m.sub}
                </p>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
