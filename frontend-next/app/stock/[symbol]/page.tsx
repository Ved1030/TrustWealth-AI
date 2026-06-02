"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowUpRight, TrendingUp, TrendingDown, Minus } from "lucide-react";
import { MetricCard } from "@/components/ui/MetricCard";
import { PortfolioChart } from "@/components/charts/PortfolioChart";
import { SentimentChart } from "@/components/charts/SentimentChart";
import { useStockAnalysis } from "@/hooks/useStockAnalysis";
import { getStockHistory } from "@/services/stock";
import type { StockHistory } from "@/types/stock";
import { AIInsightsPanel } from "@/components/ai/AIInsightsPanel";
import { Badge } from "@/components/ui/Badge";

const regimeRecommendations: Record<string, string> = {
  BULL: "BUY",
  BEAR: "SELL",
  SIDEWAYS: "HOLD",
  CRASH: "SELL",
};

export default function StockPage() {
  const params = useParams();
  const symbol = typeof params?.symbol === "string" ? decodeURIComponent(params.symbol).toUpperCase() : "";

  const { data, loading, error } = useStockAnalysis(symbol);
  const [history, setHistory] = useState<StockHistory[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    if (symbol) {
      setHistoryLoading(true);
      getStockHistory(symbol)
        .then(setHistory)
        .catch(() => setHistory([]))
        .finally(() => setHistoryLoading(false));
    }
  }, [symbol]);

  if (!symbol) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-muted-foreground font-medium">Invalid symbol</p>
      </div>
    );
  }

  const regime = data?.risk?.market_regime || data?.crash?.metrics?.regime || "SIDEWAYS";
  const recommendation = regimeRecommendations[regime?.toUpperCase()] || "HOLD";
  const trustScore = data?.trust?.trust_score ?? 72;
  const crashProb = data?.crash?.crash_probability ?? 25;
  const riskScore = data?.risk?.risk_score ?? 35;

  return (
    <div className="max-w-7xl mx-auto p-6 lg:p-8 space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-foreground tracking-tight flex items-center gap-3">
              {symbol}
              <Badge variant="primary">EQUITY</Badge>
            </h1>
            <p className="text-sm text-muted-foreground">AI-powered analysis</p>
          </div>
        </div>

        {data?.recommendation && (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-border">
              <span className="text-xs text-muted-foreground">AI:</span>
              <span className={`text-xs font-bold ${
                recommendation === "BUY" ? "text-success" :
                recommendation === "SELL" ? "text-danger" : "text-warning"
              }`}>
                {recommendation}
              </span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/5 border border-primary/10">
              <span className="text-xs text-muted-foreground">Trust:</span>
              <span className="text-xs font-bold text-primary">{trustScore}%</span>
            </div>
          </div>
        )}
      </motion.div>

      {error ? (
        <div className="bg-danger/5 border border-danger/20 rounded-2xl p-6 text-center">
          <p className="text-danger font-medium text-sm">{error}</p>
        </div>
      ) : (
        <>
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <MetricCard
                title="Trust Score"
                value={loading || !data?.trust ? "..." : `${data.trust.trust_score}%`}
                trend={trustScore >= 60 ? "up" : "neutral"}
                color="var(--primary)"
                subtitle="AI confidence metric"
                icon={ArrowUpRight}
                loading={loading && !data?.trust}
              />
              <MetricCard
                title="Risk Score"
                value={loading || !data?.risk ? "..." : `${data.risk.risk_score}/100`}
                trend={riskScore <= 40 ? "up" : riskScore <= 70 ? "neutral" : "down"}
                color={riskScore <= 40 ? "var(--success)" : riskScore <= 70 ? "var(--warning)" : "var(--danger)"}
                subtitle={`Beta: ${data?.risk?.beta || '-'}`}
                icon={TrendingUp}
                loading={loading && !data?.risk}
              />
              <MetricCard
                title="Crash Prob."
                value={loading || !data?.crash ? "..." : `${data.crash.crash_probability}%`}
                trend={crashProb <= 30 ? "up" : "down"}
                color={crashProb <= 30 ? "var(--success)" : "var(--danger)"}
                subtitle="7-day forecast"
                icon={TrendingDown}
                loading={loading && !data?.crash}
              />
              <MetricCard
                title="Health Score"
                value={loading || !data?.risk ? "..." : `${100 - (data.risk.risk_score || 0)}/100`}
                trend={riskScore <= 40 ? "up" : "down"}
                color="var(--success)"
                subtitle="Overall stability"
                icon={Minus}
                loading={loading && !data?.risk}
              />
            </div>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="lg:col-span-2"
            >
              <PortfolioChart
                data={history}
                symbol={symbol}
                loading={historyLoading}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="space-y-6"
            >
              <AIInsightsPanel
                symbol={symbol}
                recommendation={recommendation}
                confidence={data?.recommendation?.confidence ? Math.round(data.recommendation.confidence * 100) : 75}
                trustScore={Math.round(trustScore)}
                loading={loading}
              />
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-2 gap-6"
          >
            <SentimentChart loading={loading} />
            <div className="rounded-2xl border border-border bg-card/40 p-6 flex items-center justify-center">
              <p className="text-sm text-muted">Additional analysis coming soon</p>
            </div>
          </motion.div>
        </>
      )}
    </div>
  );
}
