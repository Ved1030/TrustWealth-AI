"use client";

import { Suspense } from "react";
import { motion } from "framer-motion";
import { LineChart, RefreshCw, AlertTriangle } from "lucide-react";
import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import { PageSkeleton } from "@/components/ui/LoadingSkeleton";
import { useMarketIntelligence } from "@/hooks/useMarketIntelligence";

import { useMemo } from "react";
import { LiveMarketOverview } from "@/components/market/LiveMarketOverview";
import { AISentimentGauges } from "@/components/market/AISentimentGauges";
import { SectorRotationPanel, SmartMoneyTracker } from "@/components/market/SectorSmartMoney";
import { BreakoutScanner, AnomalyDetector } from "@/components/market/BreakoutAnomaly";
import { GlobalMarketIntel, AIMarketNews, EconomicCalendar } from "@/components/market/GlobalNewsCalendar";
import { MarketHeatmap } from "@/components/market/MarketHeatmapSection";
import { DerivativesIntel, MarketBreadth } from "@/components/market/DerivativesBreadth";
import { PreMarketPrediction, AIDailyBrief } from "@/components/market/PredictionBrief";
import { ChartCard } from "@/components/charts/ChartCard";
import type { ChartCardConfig, ChartCardPortfolio } from "@/components/charts/ChartCard";

function MarketDashboardInner() {
  const {
    overview, sectors, institutional, breakouts,
    regime, options, anomalies, volatility,
    premarket, brief, global, news,
    calendar, heatmap, breadth,
    loading, error, refetch,
  } = useMarketIntelligence(30000);

  // Build chart configs and portfolio context
  const chartPortfolio: ChartCardPortfolio = {};

  const sentimentGaugesConfig: ChartCardConfig = {
    chartId: "market-sentiment-gauges",
    chartType: "sentiment-chart",
    title: "Market Sentiment & Regime",
    currentValue: overview?.market_status === "open" ? 65 : 50,
    metricName: "Market Sentiment",
    labels: ["Sentiment", "Regime", "Volatility"],
    values: [overview?.market_status === "open" ? 65 : 50, regime === "BULL" ? 80 : regime === "BEAR" ? 20 : 50, volatility?.current || 30],
    dataPoints: 3,
  };

  const sectorRotationConfig: ChartCardConfig = {
    chartId: "sector-rotation",
    chartType: "sector-chart",
    title: "Sector Rotation",
    currentValue: sectors?.length || 0,
    dataPoints: sectors?.length || 0,
    labels: sectors?.map((s: any) => s.name) || [],
    values: sectors?.map((s: any) => s.change || 0) || [],
  };

  const smartMoneyConfig: ChartCardConfig = {
    chartId: "smart-money-tracker",
    chartType: "bar",
    title: "Smart Money Tracker",
    currentValue: institutional?.fii_activity || 0,
    dataPoints: 5,
  };

  const breakoutConfig: ChartCardConfig = {
    chartId: "breakout-scanner",
    chartType: "momentum-chart",
    title: "Breakout Scanner",
    currentValue: breakouts?.length || 0,
    dataPoints: breakouts?.length || 0,
  };

  const anomalyConfig: ChartCardConfig = {
    chartId: "anomaly-detector",
    chartType: "volatility-chart",
    title: "Anomaly Detector",
    currentValue: anomalies?.length || 0,
    dataPoints: anomalies?.length || 0,
  };

  const marketHeatmapConfig: ChartCardConfig = {
    chartId: "market-heatmap",
    chartType: "heatmap",
    title: "Market Heatmap",
    currentValue: heatmap?.length || 0,
    dataPoints: heatmap?.length || 12,
  };

  const marketBreadthConfig: ChartCardConfig = {
    chartId: "market-breadth",
    chartType: "bar",
    title: "Market Breadth",
    currentValue: breadth?.advancers || 0,
    previousValue: breadth?.decliners || 0,
    dataPoints: 2,
  };

  const premarketConfig: ChartCardConfig = {
    chartId: "premarket-prediction",
    chartType: "prediction-chart",
    title: "Pre-Market Prediction",
    currentValue: premarket?.confidence || 0,
    metricName: "Prediction Confidence",
  };

  const derivativesConfig: ChartCardConfig = {
    chartId: "derivatives-intel",
    chartType: "bar",
    title: "Derivatives Intelligence",
    currentValue: options?.oi_change || 0,
    previousValue: 0,
    dataPoints: options?.stocks?.length || 5,
  };

  return (
    <PageContainer>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-3 px-4 py-3 rounded-xl bg-destructive/10 border border-destructive/20 text-sm"
          >
            <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
            <span className="text-destructive-foreground flex-1">
              Backend connection lost. Showing fallback dynamic data.
            </span>
            <button
              onClick={refetch}
              className="text-xs font-medium text-destructive hover:underline shrink-0"
            >
              Retry Now
            </button>
          </motion.div>
        )}

        <div className="flex items-center justify-between gap-4">
          <SectionHeader
            title="Market Intelligence"
            description="AI-powered institutional market intelligence command center"
            icon={<LineChart size={20} className="text-primary" />}
          />
          <button
            onClick={refetch}
            className="flex items-center justify-center w-8 h-8 rounded-lg bg-card border border-border text-muted hover:text-foreground transition-all shrink-0"
          >
            <RefreshCw size={13} />
          </button>
        </div>

        {loading && !overview ? (
          <PageSkeleton />
        ) : (
          <div>
            {/* SECTION 1 — LIVE MARKET OVERVIEW */}
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.02 }}>
              <LiveMarketOverview data={overview} loading={loading} />
            </motion.div>

            {/* SECTION 2 — SENTIMENT + REGIME + VOLATILITY */}
            <ChartCard config={sentimentGaugesConfig} portfolio={chartPortfolio} className="card-analytics">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.06 }}>
                <AISentimentGauges loading={loading} regime={regime} volatility={volatility} />
              </motion.div>
            </ChartCard>

            {/* SECTION 3 + 4 — SECTORS + SMART MONEY */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <ChartCard config={sectorRotationConfig} portfolio={chartPortfolio} className="card-analytics">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                  <SectorRotationPanel data={sectors} loading={loading} />
                </motion.div>
              </ChartCard>
              <ChartCard config={smartMoneyConfig} portfolio={chartPortfolio} className="card-analytics">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
                  <SmartMoneyTracker data={institutional} loading={loading} />
                </motion.div>
              </ChartCard>
            </div>

            {/* SECTION 5 + 13 — BREAKOUTS + ANOMALIES */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <ChartCard config={breakoutConfig} portfolio={chartPortfolio} className="card-analytics">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.14 }}>
                  <BreakoutScanner data={breakouts} loading={loading} />
                </motion.div>
              </ChartCard>
              <ChartCard config={anomalyConfig} portfolio={chartPortfolio} className="card-analytics">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }}>
                  <AnomalyDetector data={anomalies} loading={loading} />
                </motion.div>
              </ChartCard>
            </div>

            {/* SECTION 6 + 7 — GLOBAL + NEWS (no chart, skip) */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}>
                <GlobalMarketIntel data={global} loading={loading} />
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                <AIMarketNews data={news} loading={loading} />
              </motion.div>
            </div>

            {/* SECTION 8 + 11 — CALENDAR + DERIVATIVES */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.22 }}>
                <EconomicCalendar data={calendar} loading={loading} />
              </motion.div>
              <ChartCard config={derivativesConfig} portfolio={chartPortfolio} className="card-analytics">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.24 }}>
                  <DerivativesIntel data={options} loading={loading} />
                </motion.div>
              </ChartCard>
            </div>

            {/* SECTION 9 — HEATMAP */}
            <ChartCard config={marketHeatmapConfig} portfolio={chartPortfolio} className="card-chart">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.26 }}>
                <MarketHeatmap data={heatmap} loading={loading} />
              </motion.div>
            </ChartCard>

            {/* SECTION 12 — BREADTH */}
            <ChartCard config={marketBreadthConfig} portfolio={chartPortfolio} className="card-analytics">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.28 }}>
                <MarketBreadth data={breadth} loading={loading} />
              </motion.div>
            </ChartCard>

            {/* SECTION 15 — PRE-MARKET */}
            <ChartCard config={premarketConfig} portfolio={chartPortfolio} className="card-analytics">
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                <PreMarketPrediction data={premarket} loading={loading} />
              </motion.div>
            </ChartCard>

            {/* SECTION 16 — AI DAILY BRIEF */}
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.32 }}>
              <AIDailyBrief data={brief} loading={loading} />
            </motion.div>
          </div>
        )}
    </PageContainer>
  );
}

export default function MarketPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MarketDashboardInner />
    </Suspense>
  );
}
