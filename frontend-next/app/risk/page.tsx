"use client";

import { useState, useEffect, useMemo } from "react";
import { motion } from "framer-motion";
import { Shield, AlertTriangle, Brain, Radar, Activity, Skull, Gauge } from "lucide-react";

import { ChartCard } from "@/components/charts/ChartCard";
import type { ChartCardConfig, ChartCardPortfolio } from "@/components/charts/ChartCard";
import { PageContainer } from "@/components/layout/PageContainer";
import RiskCommandCenter from "@/components/risk/RiskCommandCenter";
import ExposureBattlefield from "@/components/risk/ExposureBattlefield";
import CrashProbabilityEngine from "@/components/risk/CrashProbabilityEngine";
import DrawdownSimulator from "@/components/risk/DrawdownSimulator";
import LiquidityStressAnalyzer from "@/components/risk/LiquidityStressAnalyzer";
import BlackSwanMonitor from "@/components/risk/BlackSwanMonitor";
import SurvivalEngine from "@/components/risk/SurvivalEngine";
import HedgeEngine from "@/components/risk/HedgeEngine";
import MarketStressRadar from "@/components/risk/MarketStressRadar";
import WeaknessDetector from "@/components/risk/WeaknessDetector";
import RiskReturnOptimizer from "@/components/risk/RiskReturnOptimizer";
import PortfolioThreatMatrix from "@/components/risk/PortfolioThreatMatrix";
import SystemicRiskMonitor from "@/components/risk/SystemicRiskMonitor";
import CrisisSimulationEngine from "@/components/risk/CrisisSimulationEngine";
import AIInsightsEngine from "@/components/risk/AIInsightsEngine";

import {
  getCommandCenter, getExposure, getCrashProbability,
  getLiquidity, getCorrelation, getTimeline,
  getWeakness, getBlackSwan, getOptimizer,
  getHedge, getStressRadar, getSurvival, getInsights,
} from "@/services/risk";

export default function RiskPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cc, setCc] = useState<any>(null);
  const [exposure, setExposure] = useState<any>(null);
  const [crash, setCrash] = useState<any>(null);
  const [liquidity, setLiquidity] = useState<any>(null);
  const [correlation, setCorrelation] = useState<any>(null);
  const [corrMatrix, setCorrMatrix] = useState<any>(null);
  const [timeline, setTimeline] = useState<any>(null);
  const [weakness, setWeakness] = useState<any>(null);
  const [blackSwan, setBlackSwan] = useState<any>(null);
  const [optimizer, setOptimizer] = useState<any>(null);
  const [hedge, setHedge] = useState<any>(null);
  const [stress, setStress] = useState<any>(null);
  const [survival, setSurvival] = useState<any>(null);
  const [insights, setInsights] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const results = await Promise.allSettled([
        getCommandCenter(), getExposure(), getCrashProbability(),
        getLiquidity(), getCorrelation(), getTimeline(),
        getWeakness(), getBlackSwan(), getOptimizer(),
        getHedge(), getStressRadar(), getSurvival(), getInsights(),
      ]);
      const values = results.map((r) => (r.status === "fulfilled" ? r.value : null));
      const errs = results.filter((r) => r.status === "rejected").length;
      if (errs > 7) {
        setError("Multiple risk data sources unavailable. Check backend connection.");
      }
      setCc(values[0]);
      setExposure(values[1]);
      setCrash(values[2]);
      setLiquidity(values[3]);
      if (values[4]) {
        const d = values[4] as any;
        setCorrelation(d.top_pairs ?? null);
        setCorrMatrix(d.correlation_matrix ?? null);
      }
      setTimeline(values[5]);
      setWeakness(values[6]);
      setBlackSwan(values[7]);
      setOptimizer(values[8]);
      setHedge(values[9]);
      setStress(values[10]);
      setSurvival(values[11]);
      if (values[12]) {
        setInsights(values[12] as any[]);
      }
    } catch {
      setError("Failed to load risk data");
    } finally {
      setLoading(false);
    }
  }

  const hasData = cc && !error;

  // Chart configs for risk sections
  const chartPortfolio: ChartCardPortfolio = useMemo(() => ({
    riskReport: {
      risk_score: cc?.risk_score ?? 0,
      health_score: survival?.score ?? 0,
      diversification_score: exposure?.diversification ?? 0,
      crash_survival_score: survival?.score ?? 0,
      financial_freedom_score: optimizer?.sharpe ? Math.min(100, Math.round(optimizer.sharpe * 20)) : 0,
      portfolio_grade: cc?.grade || (cc?.risk_score < 30 ? 'A' : cc?.risk_score < 50 ? 'B' : 'C'),
    },
    trustReport: survival?.score ? { trust_score: Math.round(survival.score) } : undefined,
  }), [cc, survival, exposure, optimizer]);

  const commandCenterConfig: ChartCardConfig = {
    chartId: "risk-command-center",
    chartType: "risk-chart",
    title: "AI Risk Command Center",
    currentValue: cc?.risk_score ?? 0,
    metricName: "Risk Score",
    totalValue: cc?.total_portfolio_value ?? 0,
  };

  const exposureConfig: ChartCardConfig = {
    chartId: "risk-exposure",
    chartType: "pie",
    title: "Exposure Battlefield",
    currentValue: exposure?.concentration ?? 0,
    labels: exposure?.sectors?.map((s: any) => s.name) || [],
    values: exposure?.sectors?.map((s: any) => s.weight) || [],
  };

  const crashConfig: ChartCardConfig = {
    chartId: "crash-probability",
    chartType: "gauge",
    title: "Crash Probability Engine",
    currentValue: crash?.probability ?? 0,
    metricName: "Crash Probability",
    targetValue: 30,
  };

  const crisisConfig: ChartCardConfig = {
    chartId: "crisis-simulation",
    chartType: "stress-test-chart",
    title: "Crisis Simulation Engine",
    currentValue: 0,
    totalValue: cc?.total_portfolio_value || 0,
  };

  const threatMatrixConfig: ChartCardConfig = {
    chartId: "threat-matrix",
    chartType: "heatmap",
    title: "Portfolio Threat Matrix",
    dataPoints: corrMatrix?.length || 5,
  };

  const liquidityConfig: ChartCardConfig = {
    chartId: "liquidity-stress",
    chartType: "gauge",
    title: "Liquidity Stress Analyzer",
    currentValue: liquidity?.score ?? 0,
    metricName: "Liquidity Score",
  };

  const blackSwanConfig: ChartCardConfig = {
    chartId: "black-swan",
    chartType: "risk-chart",
    title: "Black Swan Monitor",
    currentValue: blackSwan?.risk ?? 0,
    metricName: "Black Swan Risk",
  };

  const survivalConfig: ChartCardConfig = {
    chartId: "survival-engine",
    chartType: "gauge",
    title: "Survival Engine",
    currentValue: survival?.score ?? 0,
    metricName: "Survival Score",
  };

  const systemicConfig: ChartCardConfig = {
    chartId: "systemic-risk",
    chartType: "line",
    title: "Systemic Risk Monitor",
    currentValue: timeline?.risk_level ?? 0,
    dataPoints: timeline?.history?.length || 10,
  };

  const drawdownConfig: ChartCardConfig = {
    chartId: "drawdown-simulator",
    chartType: "area",
    title: "Drawdown Simulator",
    currentValue: exposure?.max_drawdown ?? 0,
    metricName: "Max Drawdown",
  };

  const hedgeConfig: ChartCardConfig = {
    chartId: "hedge-engine",
    chartType: "bar",
    title: "Hedge Engine",
    currentValue: hedge?.effectiveness ?? 0,
    metricName: "Hedge Effectiveness",
  };

  const stressRadarConfig: ChartCardConfig = {
    chartId: "market-stress-radar",
    chartType: "radar",
    title: "Market Stress Radar",
    currentValue: stress?.level ?? 0,
    dataPoints: 6,
  };

  const weaknessConfig: ChartCardConfig = {
    chartId: "weakness-detector",
    chartType: "bar",
    title: "Weakness Detector",
    currentValue: weakness?.count ?? 0,
    values: weakness?.items?.map((i: any) => i.severity) || [],
    labels: weakness?.items?.map((i: any) => i.name) || [],
  };

  const optimizerConfig: ChartCardConfig = {
    chartId: "risk-return-optimizer",
    chartType: "scatter",
    title: "Risk Return Optimizer",
    currentValue: optimizer?.sharpe ?? 0,
    metricName: "Sharpe Ratio",
  };

  return (
    <PageContainer>
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-red-500/20 via-amber-500/20 to-emerald-500/20 border border-red-500/20 flex items-center justify-center">
              <Shield className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold text-foreground tracking-tight">AI Risk Intelligence Center</h1>
              <p className="text-sm text-muted-foreground">Institutional-grade downside protection & portfolio defense analytics</p>
            </div>
          </div>
          {error && (
            <button
              onClick={loadData}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm font-medium hover:bg-red-500/20 transition-colors"
            >
              <AlertTriangle className="w-4 h-4" />
              Retry
            </button>
          )}
        </motion.div>

        {!hasData && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative overflow-hidden rounded-2xl border border-dashed border-amber-500/30 bg-gradient-to-br from-amber-500/5 via-deep to-amber-500/5 p-12 text-center"
          >
            <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-amber-500/30 to-transparent" />
            <Gauge className="w-16 h-16 text-amber-400/60 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-foreground mb-2">Upload portfolio to activate AI Risk Intelligence</h2>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Upload your portfolio holdings to unlock real-time institutional risk analytics,
              crisis simulation, correlation matrices, and AI-powered defense recommendations.
            </p>
          </motion.div>
        )}

        {hasData && (
          <>
            {/* Section 1: AI Risk Command Center */}
            <ChartCard config={commandCenterConfig} portfolio={chartPortfolio} className="card-analytics">
              <RiskCommandCenter
                cc={cc}
                crash={crash}
                exposure={exposure}
                loading={loading}
                error={error}
              />
            </ChartCard>

            {/* Section 2: Exposure + Crash */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ChartCard config={exposureConfig} portfolio={chartPortfolio} className="card-analytics">
                <ExposureBattlefield data={exposure} loading={loading} />
              </ChartCard>
              <ChartCard config={crashConfig} portfolio={chartPortfolio} className="card-analytics">
                <CrashProbabilityEngine data={crash} loading={loading} />
              </ChartCard>
            </div>

            {/* Section 3: Crisis Simulation Engine */}
            <ChartCard config={crisisConfig} portfolio={chartPortfolio} className="card-chart">
              <CrisisSimulationEngine />
            </ChartCard>

            {/* Section 4: Portfolio Threat Matrix + Liquidity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ChartCard config={threatMatrixConfig} portfolio={chartPortfolio} className="card-analytics">
                <PortfolioThreatMatrix data={corrMatrix} topPairs={correlation} loading={loading} />
              </ChartCard>
              <ChartCard config={liquidityConfig} portfolio={chartPortfolio} className="card-analytics">
                <LiquidityStressAnalyzer data={liquidity} loading={loading} />
              </ChartCard>
            </div>

            {/* Section 5: Black Swan + Survival */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ChartCard config={blackSwanConfig} portfolio={chartPortfolio} className="card-analytics">
                <BlackSwanMonitor data={blackSwan} loading={loading} />
              </ChartCard>
              <ChartCard config={survivalConfig} portfolio={chartPortfolio} className="card-analytics">
                <SurvivalEngine data={survival} loading={loading} />
              </ChartCard>
            </div>

            {/* Section 6: Systemic Risk Monitor + Drawdown */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ChartCard config={systemicConfig} portfolio={chartPortfolio} className="card-analytics">
                <SystemicRiskMonitor data={timeline} loading={loading} />
              </ChartCard>
              <ChartCard config={drawdownConfig} portfolio={chartPortfolio} className="card-analytics">
                <DrawdownSimulator exposure={exposure} />
              </ChartCard>
            </div>

            {/* Section 7: Hedge Engine + Market Stress Radar */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ChartCard config={hedgeConfig} portfolio={chartPortfolio} className="card-analytics">
                <HedgeEngine data={hedge} loading={loading} />
              </ChartCard>
              <ChartCard config={stressRadarConfig} portfolio={chartPortfolio} className="card-analytics">
                <MarketStressRadar data={stress} loading={loading} />
              </ChartCard>
            </div>

            {/* Section 8: AI Insights Engine */}
            <ChartCard config={{ chartId: "ai-insights", chartType: "risk-chart", title: "AI Insights Engine", currentValue: insights.length, dataPoints: insights.length }} portfolio={chartPortfolio} className="card-analytics">
              <AIInsightsEngine insights={insights} loading={loading} />
            </ChartCard>

            {/* Section 9: Weakness Detector + Risk Return Optimizer */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <ChartCard config={weaknessConfig} portfolio={chartPortfolio} className="card-analytics">
                <WeaknessDetector data={weakness} loading={loading} />
              </ChartCard>
              <ChartCard config={optimizerConfig} portfolio={chartPortfolio} className="card-analytics">
                <RiskReturnOptimizer data={optimizer} loading={loading} />
              </ChartCard>
            </div>
          </>
        )}
    </PageContainer>
  );
}
