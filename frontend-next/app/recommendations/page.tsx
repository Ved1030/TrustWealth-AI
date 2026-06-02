"use client";

import { useMemo, useCallback } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import { useRecommendations } from "@/hooks/useRecommendations";
import { useRecommendationFilters } from "@/hooks/useRecommendationFilters";

import RecommendationOverview from "@/components/recommendations/RecommendationOverview";
import RecommendationFilters from "@/components/recommendations/RecommendationFilters";
import RecommendationFeed from "@/components/recommendations/RecommendationFeed";
import OpportunityRankingTable from "@/components/recommendations/OpportunityRankingTable";
import ConvictionPicks from "@/components/recommendations/ConvictionPicks";
import RecommendationTimeline from "@/components/recommendations/RecommendationTimeline";
import AggressiveGrowthGrid from "@/components/recommendations/AggressiveGrowthGrid";
import InvestmentThemes from "@/components/recommendations/InvestmentThemes";
import SignalAlertsPanel from "@/components/recommendations/SignalAlertsPanel";
import MarketSignalsPanel from "@/components/recommendations/MarketSignalsPanel";
import { PageContainer } from "@/components/layout/PageContainer";
import { ChartCard } from "@/components/charts/ChartCard";
import type { ChartCardConfig, ChartCardPortfolio } from "@/components/charts/ChartCard";

export default function RecommendationsPage() {
  const router = useRouter();
  const { recommendations, conviction, themes, accuracy, loading } = useRecommendations();

  const { filters, setFilter, resetFilters, activeCount, toApiFilters } = useRecommendationFilters();

  const filteredRecommendations = useMemo(() => {
    let items = [...recommendations];
    const apiFilters = toApiFilters();
    if (apiFilters.recommendation) items = items.filter((r) => r.recommendation === apiFilters.recommendation);
    if (apiFilters.sector) items = items.filter((r) => r.sector === apiFilters.sector);
    if (apiFilters.risk_level) items = items.filter((r) => r.risk_level === apiFilters.risk_level);
    if (apiFilters.exchange) items = items.filter((r) => r.exchange === apiFilters.exchange);
    const sortBy = apiFilters.sort_by || "confidence";
    const sortOrder = apiFilters.sort_order || "desc";
    const reverse = sortOrder === "desc";
    if (sortBy === "upside") items.sort((a, b) => reverse ? b.upside_potential - a.upside_potential : a.upside_potential - b.upside_potential);
    else if (sortBy === "risk") {
      const rm: Record<string, number> = { Low: 0, Medium: 1, High: 2 };
      items.sort((a, b) => reverse ? (rm[b.risk_level] || 1) - (rm[a.risk_level] || 1) : (rm[a.risk_level] || 1) - (rm[b.risk_level] || 1));
    } else if (sortBy === "ai_score") items.sort((a, b) => reverse ? b.ai_score - a.ai_score : a.ai_score - b.ai_score);
    else items.sort((a, b) => reverse ? b.confidence - a.confidence : a.confidence - b.confidence);
    return items;
  }, [recommendations, toApiFilters]);

  const overviewStats = useMemo(() => {
    const counts = { strongBuy: 0, buy: 0, hold: 0, sell: 0, total: recommendations.length };
    let totalConf = 0;
    recommendations.forEach((r) => {
      if (r.recommendation === "STRONG BUY") counts.strongBuy++;
      else if (r.recommendation === "BUY") counts.buy++;
      else if (r.recommendation === "HOLD") counts.hold++;
      else if (r.recommendation === "SELL") counts.sell++;
      totalConf += r.confidence;
    });
    const avgConf = recommendations.length ? Math.round(totalConf / recommendations.length) : 0;
    const mood = counts.strongBuy + counts.buy > counts.hold + counts.sell ? "Bullish" : counts.sell > counts.buy ? "Bearish" : "Neutral";

    // Portfolio Match Score — rough proxy from recommendation distribution
    const portfolioMatch = counts.strongBuy + counts.buy > 0
      ? Math.min(99, Math.round(
          (avgConf * 0.5) +
          (((counts.strongBuy + counts.buy) / Math.max(counts.total, 1)) * 100 * 0.3) +
          (counts.sell === 0 ? 20 : 0)
        ))
      : 0;

    return { ...counts, marketMood: mood, overallConfidence: avgConf, portfolioMatch };
  }, [recommendations]);

  // Debug logging
  console.log("[Recommendations] Recommendations count:", recommendations.length);
  console.log("[Recommendations] Overview stats:", overviewStats);

  // Always show data during loading if available — don't hide behind skeletons
  const hasData = recommendations.length > 0;

  const handleAnalyze = useCallback((symbol: string) => router.push(`/recommendations/${symbol}`), [router]);

  const chartPortfolio: ChartCardPortfolio = {};

  const overviewChartConfig: ChartCardConfig = {
    chartId: "rec-overview",
    chartType: "bar",
    title: "Recommendation Overview",
    currentValue: overviewStats.overallConfidence,
    metricName: "Avg Confidence",
    dataPoints: 4,
    labels: ["Strong Buy", "Buy", "Hold", "Sell"],
    values: [overviewStats.strongBuy, overviewStats.buy, overviewStats.hold, overviewStats.sell],
  };

  const timelineChartConfig: ChartCardConfig = {
    chartId: "rec-timeline",
    chartType: "line",
    title: "Recommendation Timeline",
    currentValue: recommendations.length,
    dataPoints: recommendations.length,
  };

  const marketSignalsConfig: ChartCardConfig = {
    chartId: "rec-market-signals",
    chartType: "sentiment-chart",
    title: "Market Signals",
    currentValue: overviewStats.overallConfidence,
    dataPoints: recommendations.length,
  };

  return (
    <PageContainer>
      <div className="space-y-5 pb-10">
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <h1 className="text-lg lg:text-xl font-bold text-foreground tracking-tight">AI Opportunity Engine</h1>
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-primary/5 border border-primary/20">
                <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse shadow-[0_0_6px_var(--primary)]" />
                <span className="text-[10px] font-semibold text-primary tracking-wider uppercase">{loading ? "Loading" : "Live"}</span>
              </div>
            </div>
          </div>
        </motion.div>

        <ChartCard config={overviewChartConfig} portfolio={chartPortfolio} className="card-analytics">
          <RecommendationOverview stats={overviewStats} loading={loading} hasData={hasData} />
        </ChartCard>
        <RecommendationFilters filters={filters} setFilter={setFilter} resetFilters={resetFilters} activeCount={activeCount} />
        <RecommendationFeed items={filteredRecommendations} loading={loading} onAnalyze={handleAnalyze} />
        <OpportunityRankingTable items={filteredRecommendations} loading={loading} onAnalyze={handleAnalyze} />

        {conviction && (
          <ConvictionPicks
            highConviction={conviction.high_conviction}
            safePicks={conviction.safe_picks}
            aggressiveGrowth={conviction.aggressive_growth}
            swingTrades={conviction.swing_trades}
            loading={loading}
            onAnalyze={handleAnalyze}
          />
        )}

        {conviction?.aggressive_growth && conviction.aggressive_growth.length >= 3 && (
          <AggressiveGrowthGrid items={conviction.aggressive_growth} loading={loading} onAnalyze={handleAnalyze} />
        )}

        <ChartCard config={timelineChartConfig} portfolio={chartPortfolio} className="card-chart">
          <RecommendationTimeline items={recommendations} loading={loading} />
        </ChartCard>
        <InvestmentThemes themes={themes} loading={loading} />

        <ChartCard config={marketSignalsConfig} portfolio={chartPortfolio} className="card-analytics">
          <MarketSignalsPanel recommendations={recommendations} loading={loading} />
        </ChartCard>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <SignalAlertsPanel loading={loading} />
        </div>
      </div>
    </PageContainer>
  );
}
