"use client";

import { useMemo, Suspense } from "react";
import { motion } from "framer-motion";
import { RefreshCw, AlertTriangle } from "lucide-react";
import SmartSearchBar from "@/components/search/SmartSearchBar";
import { useStockDashboard } from "@/hooks/useStockDashboard";
import { PageContainer } from "@/components/layout/PageContainer";

import { AnalyticsGrid } from "@/components/dashboard/AnalyticsGrid";
import { LiveStockChart } from "@/components/charts/LiveStockChart";
import { SentimentAnalysisChart } from "@/components/analytics/SentimentAnalysisChart";
import { AIInsightsPanel } from "@/components/ai/AIInsightsPanel";
import { VolatilityTrendChart } from "@/components/charts/VolatilityTrendChart";
import { AIConfidenceTimeline } from "@/components/charts/AIConfidenceTimeline";
import { VolumeAnalysisChart } from "@/components/charts/VolumeAnalysisChart";
import { TechnicalIndicatorsPanel } from "@/components/charts/TechnicalIndicatorsPanel";
import { SectorHeatmap } from "@/components/charts/SectorHeatmap";
import { PredictionConfidenceMeter } from "@/components/charts/PredictionConfidenceMeter";
import { IntradayMomentumChart } from "@/components/charts/IntradayMomentumChart";
import { MarketPulsePanel } from "@/components/dashboard/MarketPulsePanel";
import { PageSkeleton } from "@/components/ui/LoadingSkeleton";
import { ChartCard } from "@/components/charts/ChartCard";
import type { ChartCardConfig, ChartCardPortfolio } from "@/components/charts/ChartCard";

function DashboardInner() {
  const {
    symbol,
    handleAnalyze,
    refetch,
    data,
    loading,
    error,
    TRENDING_SYMBOLS,
  } = useStockDashboard();

  const regime = data?.market_regime || "SIDEWAYS";
  const recommendation = data?.recommendation || "HOLD";
  const trustScore = data?.trust_score ?? 72;
  const riskScore = data?.risk_score ?? 35;
  const crashProb = data?.crash_probability ?? 25;
  const healthScore = data?.health_score ?? 75;
  const sentimentScore = data?.sentiment?.overall ?? 50;
  const confidence = data?.ai_confidence ?? 78;

  const analyticsData = useMemo(
    () => ({
      trustScore: Math.round(trustScore),
      riskScore: Math.round(riskScore),
      crashProbability: Math.round(crashProb),
      healthScore: Math.round(healthScore),
      sentimentScore: sentimentScore / 100,
      marketRegime: regime,
    }),
    [trustScore, riskScore, crashProb, healthScore, sentimentScore, regime]
  );

  const sentimentPct = Math.round(sentimentScore);
  const aiInsights = useMemo(
    () => [
      {
        type: (sentimentPct > 50 ? "positive" : "info") as "positive" | "info",
        message: `${symbol} sentiment is ${sentimentPct > 50 ? "positive (" + sentimentPct + "%)" : "neutral (" + sentimentPct + "%)"} — ${sentimentPct > 60 ? "bullish momentum detected" : sentimentPct > 40 ? "balanced sentiment" : "cautious sentiment"}`,
      },
      {
        type: (riskScore < 40 ? "positive" : riskScore < 70 ? "warning" : "negative") as "positive" | "warning" | "negative",
        message: `${symbol} risk score at ${riskScore}/100 — ${riskScore < 40 ? "low risk environment" : riskScore < 70 ? "moderate risk - monitor positions" : "elevated risk - consider hedging"}`,
      },
      {
        type: (crashProb < 30 ? "info" : "warning") as "info" | "warning",
        message: `${symbol} crash probability at ${crashProb}% — ${crashProb < 30 ? "within normal range" : "elevated - consider protective measures"}`,
      },
      {
        type: (regime?.toUpperCase() === "BULL" ? "positive" : "info") as "positive" | "info",
        message: `${regime} regime detected for ${symbol} — ${regime === "BULL" ? "favorable for equity exposure" : regime === "BEAR" ? "defensive positioning advised" : "range-bound market - stock selection key"}`,
      },
    ],
    [symbol, sentimentPct, riskScore, crashProb, regime]
  );

  // Build chart configs and portfolio context
  const chartPortfolio: ChartCardPortfolio = useMemo(() => ({
    riskReport: {
      risk_score: riskScore,
      health_score: healthScore,
      crash_survival_score: crashProb,
      financial_freedom_score: trustScore,
      portfolio_grade: regime === "BULL" ? "A" : regime === "BEAR" ? "C" : "B",
    },
    trustReport: { trust_score: Math.round(trustScore) },
  }), [riskScore, healthScore, crashProb, trustScore, regime]);

  const liveStockConfig: ChartCardConfig = useMemo(() => ({
    chartId: "live-stock",
    chartType: "line",
    title: `${symbol} Live Price Chart`,
    symbol,
    currentValue: data?.current_price,
    previousValue: data?.previous_close,
    dataPoints: 100,
  }), [symbol, data?.current_price, data?.previous_close]);

  const sentimentConfig: ChartCardConfig = useMemo(() => ({
    chartId: "sentiment",
    chartType: "sentiment-chart",
    title: `${symbol} Sentiment Analysis`,
    symbol,
    metricName: "Sentiment Score",
    currentValue: sentimentScore,
    dataPoints: 4,
  }), [symbol, sentimentScore]);

  const volatilityConfig: ChartCardConfig = useMemo(() => ({
    chartId: "volatility",
    chartType: "volatility-chart",
    title: `${symbol} Volatility Trend`,
    symbol,
    metricName: "Volatility",
    currentValue: riskScore,
    previousValue: riskScore * 0.9,
    dataPoints: 30,
  }), [symbol, riskScore]);

  const aiConfConfig: ChartCardConfig = useMemo(() => ({
    chartId: "ai-confidence",
    chartType: "ai-confidence-chart",
    title: `${symbol} AI Confidence Timeline`,
    symbol,
    metricName: "AI Confidence",
    currentValue: Math.round(confidence),
    dataPoints: 10,
  }), [symbol, confidence]);

  const techIndConfig: ChartCardConfig = useMemo(() => ({
    chartId: "technical-indicators",
    chartType: "line",
    title: `${symbol} Technical Indicators`,
    symbol,
    currentValue: sentimentScore,
    dataPoints: 14,
  }), [symbol, sentimentScore]);

  const volumeConfig: ChartCardConfig = useMemo(() => ({
    chartId: "volume",
    chartType: "volume-chart",
    title: `${symbol} Volume Analysis`,
    symbol,
    currentValue: data?.volume || 0,
    dataPoints: 30,
  }), [symbol, data?.volume]);

  const momentumConfig: ChartCardConfig = useMemo(() => ({
    chartId: "momentum",
    chartType: "momentum-chart",
    title: `${symbol} Intraday Momentum`,
    symbol,
    currentValue: sentimentScore,
    dataPoints: 50,
  }), [symbol, sentimentScore]);

  const sectorConfig: ChartCardConfig = useMemo(() => ({
    chartId: "sector-heatmap",
    chartType: "heatmap",
    title: `${symbol} Sector Heatmap`,
    symbol,
    currentValue: riskScore,
    dataPoints: 10,
  }), [symbol, riskScore]);

  const predictionConfig: ChartCardConfig = useMemo(() => ({
    chartId: "prediction-confidence",
    chartType: "prediction-chart",
    title: `${symbol} Prediction Confidence`,
    symbol,
    metricName: "Prediction Confidence",
    currentValue: Math.round(confidence),
    targetValue: 80,
  }), [symbol, confidence]);

  const marketPulseConfig: ChartCardConfig = useMemo(() => ({
    chartId: "market-pulse",
    chartType: "risk-chart",
    title: `${symbol} Market Pulse`,
    symbol,
    currentValue: riskScore,
    metricName: "Market Pulse",
    dataPoints: 5,
  }), [symbol, riskScore]);

  const analyticsOverviewConfig: ChartCardConfig = useMemo(() => ({
    chartId: "analytics-overview",
    chartType: "gauge",
    title: "Portfolio Analytics Overview",
    metricName: "Overall Score",
    currentValue: Math.round((trustScore + healthScore + sentimentScore + confidence) / 4),
    dataPoints: 6,
  }), [trustScore, healthScore, sentimentScore, confidence]);

  const aiInsightsConfig: ChartCardConfig = useMemo(() => ({
    chartId: "ai-insights",
    chartType: "ai-confidence-chart",
    title: `${symbol} AI Insights`,
    symbol,
    metricName: "AI Score",
    currentValue: Math.round(confidence),
    recommendation: recommendation,
    dataPoints: 4,
  }), [symbol, confidence, recommendation]);

  return (
    <PageContainer key={symbol}>

        {error && !data && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl bg-destructive/10 border border-destructive/20 text-sm"
          >
            <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
            <span className="text-destructive-foreground flex-1">
              Backend connection lost. Retrying automatically...
            </span>
            <button
              onClick={refetch}
              className="text-xs font-medium text-destructive hover:underline shrink-0"
            >
              Retry Now
            </button>
          </motion.div>
        )}
        {error && data && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-sm"
          >
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-amber-200 flex-1">
              Showing cached data. Backend is unreachable.
            </span>
            <button
              onClick={refetch}
              className="text-xs font-medium text-amber-400 hover:underline shrink-0"
            >
              Retry
            </button>
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <h1 className="text-lg lg:text-xl font-bold text-foreground tracking-tight">
                  Terminal Dashboard
                </h1>
                <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-success/5 border border-success/20">
                  <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse shadow-[0_0_6px_var(--success)]" />
                  <span className="text-[10px] font-semibold text-success tracking-wider uppercase">
                    {loading ? "Loading" : error ? "Offline" : "Live"}
                  </span>
                </div>
              </div>
              <span className="text-xs text-muted-foreground hidden sm:inline">
                AI-powered market intelligence for{" "}
                <span className="text-foreground font-semibold">{symbol}</span>
              </span>
            </div>

            <div className="flex items-center gap-2">
              <SmartSearchBar onAnalyze={handleAnalyze} trendingSymbols={TRENDING_SYMBOLS} />
              <button
                onClick={refetch}
                className="flex items-center justify-center w-8 h-8 rounded-lg bg-card border border-border text-muted hover:text-foreground transition-all"
              >
                <RefreshCw size={13} />
              </button>
            </div>
          </div>
        </motion.div>

        {loading && !data ? (
          <PageSkeleton />
        ) : (
          <div>
            <ChartCard config={analyticsOverviewConfig} portfolio={chartPortfolio} className="card-metric">
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.03 }}>
                <AnalyticsGrid data={analyticsData} loading={false} />
              </motion.div>
            </ChartCard>

            <div className="grid grid-cols-1 xl:grid-cols-4 gap-4 mt-4">
              <ChartCard config={liveStockConfig} portfolio={chartPortfolio} className="xl:col-span-3 card-chart">
                <motion.div
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}
                  className="xl:col-span-3"
                >
                  <LiveStockChart symbol={symbol} onSymbolChange={handleAnalyze} pollInterval={5000} height={360} />
                </motion.div>
              </ChartCard>
              <ChartCard config={aiInsightsConfig} portfolio={chartPortfolio} className="h-full card-chart">
                <motion.div
                  initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
                  className="h-full"
                >
                  <AIInsightsPanel className="h-full"
                    symbol={symbol} insights={aiInsights} recommendation={recommendation}
                    confidence={Math.round(confidence)} trustScore={Math.round(trustScore)} loading={false}
                  />
                </motion.div>
              </ChartCard>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 auto-rows-fr gap-4">
              <ChartCard config={sentimentConfig} portfolio={chartPortfolio} className="card-chart">
                <motion.div className="h-full" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                  <SentimentAnalysisChart className="h-full" symbol={symbol} sentiment={data?.sentiment} loading={false} />
                </motion.div>
              </ChartCard>
              <ChartCard config={volatilityConfig} portfolio={chartPortfolio} className="card-chart">
                <motion.div className="h-full" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
                  <VolatilityTrendChart className="h-full" symbol={symbol} riskScore={riskScore} loading={false} />
                </motion.div>
              </ChartCard>
              <ChartCard config={aiConfConfig} portfolio={chartPortfolio} className="card-chart">
                <motion.div className="h-full" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}>
                  <AIConfidenceTimeline className="h-full" symbol={symbol} confidence={Math.round(confidence)} loading={false} />
                </motion.div>
              </ChartCard>
              <ChartCard config={techIndConfig} portfolio={chartPortfolio} className="card-chart">
                <motion.div className="h-full" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}>
                  <TechnicalIndicatorsPanel className="h-full" symbol={symbol} loading={false} />
                </motion.div>
              </ChartCard>
              <ChartCard config={volumeConfig} portfolio={chartPortfolio} className="card-chart">
                <motion.div className="h-full" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
                  <VolumeAnalysisChart className="h-full" symbol={symbol} loading={false} />
                </motion.div>
              </ChartCard>
              <ChartCard config={momentumConfig} portfolio={chartPortfolio} className="card-chart">
                <motion.div className="h-full" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                  <IntradayMomentumChart className="h-full" symbol={symbol} sentimentScore={sentimentScore} loading={false} />
                </motion.div>
              </ChartCard>
              <ChartCard config={sectorConfig} portfolio={chartPortfolio} className="card-chart">
                <motion.div className="h-full" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}>
                  <SectorHeatmap className="h-full" symbol={symbol} loading={false} />
                </motion.div>
              </ChartCard>
              <ChartCard config={predictionConfig} portfolio={chartPortfolio} className="card-chart">
                <motion.div className="h-full" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }}>
                  <PredictionConfidenceMeter
                    className="h-full"
                    symbol={symbol} confidence={Math.round(confidence)}
                    recommendation={recommendation} loading={false}
                  />
                </motion.div>
              </ChartCard>
              <ChartCard config={marketPulseConfig} portfolio={chartPortfolio} className="card-chart">
                <motion.div className="h-full" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.26 }}>
                  <MarketPulsePanel
                    className="h-full"
                    symbol={symbol} marketRegime={regime}
                    riskScore={riskScore} crashProbability={crashProb} loading={false}
                  />
                </motion.div>
              </ChartCard>
            </div>
          </div>
        )}
    </PageContainer>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DashboardInner />
    </Suspense>
  );
}
