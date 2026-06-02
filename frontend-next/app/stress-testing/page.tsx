"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion } from "framer-motion";
import {
  Activity, AlertTriangle, ShieldAlert,
} from "lucide-react";

import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ChartCard } from "@/components/charts/ChartCard";
import type { ChartCardConfig, ChartCardPortfolio } from "@/components/charts/ChartCard";

import { ScenarioEngine } from "@/components/stress-testing/ScenarioEngine";
import { DamageSimulator } from "@/components/stress-testing/DamageSimulator";
import { RecoveryIntelligence } from "@/components/stress-testing/RecoveryIntelligence";
import { DefenseCenter } from "@/components/stress-testing/DefenseCenter";
import { SurvivalScore } from "@/components/stress-testing/SurvivalScore";
import { BlackSwanDetector } from "@/components/stress-testing/BlackSwanDetector";
import { SectorShockMatrix } from "@/components/stress-testing/SectorShockMatrix";
import { HistoricalReplay } from "@/components/stress-testing/HistoricalReplay";
import { MarketStressMeter } from "@/components/stress-testing/MarketStressMeter";
import { CrisisTimeline } from "@/components/stress-testing/CrisisTimeline";
import { FinalAction } from "@/components/stress-testing/FinalAction";

import { loadPortfolioData } from "@/services/stress-test";
import { useAuth } from "@/context/AuthContext";
import type {
  Holding, StressTestResult,
} from "@/types/stress-test";
import { SAMPLE_HOLDINGS } from "@/services/stress-test";

export default function StressTestingPage() {
  const { user } = useAuth();
  const userId = user?.id;
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const chartPortfolio: ChartCardPortfolio = useMemo(() => ({
    holdings: holdings.map(h => ({
      symbol: h.symbol,
      sector: h.sector,
      weight: h.weight || (h.value / Math.max(holdings.reduce((s, x) => s + x.value, 0), 1) * 100),
      current_value: h.value,
      profit_loss: h.pnl,
    })),
    riskReport: result ? {
      risk_score: result.survivalScore?.overall ? 100 - result.survivalScore.overall : undefined,
      health_score: result.survivalScore?.overall,
      crash_survival_score: result.survivalScore?.overall,
    } : undefined,
  }), [holdings, result]);

  const [result, setResult] = useState<StressTestResult | null>(null);
  const [activeSection, setActiveSection] = useState<string>("all");
  const [hasRunSimulation, setHasRunSimulation] = useState(false);

  useEffect(() => {
    loadData();
  }, [userId]);

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const data = await loadPortfolioData(userId ?? 1);
      if (data.length > 0) {
        setHoldings(data);
      } else {
        setError("No portfolio holdings found. Upload holdings or use sample data.");
      }
    } catch {
      setError("Could not load portfolio data.");
    } finally {
      setLoading(false);
    }
  }

  const handleResult = useCallback((r: StressTestResult) => {
    setResult(r);
    setHasRunSimulation(true);
  }, []);

  const sections = [
    { id: "scenario", label: "Scenario Engine" },
    { id: "damage", label: "Damage Sim" },
    { id: "recovery", label: "Recovery" },
    { id: "defense", label: "Defense" },
    { id: "survival", label: "Survival" },
    { id: "blackswan", label: "Black Swan" },
    { id: "sectors", label: "Sectors" },
    { id: "replay", label: "Historical" },
    { id: "stress", label: "Market Stress" },
    { id: "timeline", label: "Timeline" },
    { id: "action", label: "Final Action" },
  ];

  return (
    <PageContainer>
      <SectionHeader
        title="AI Stress Testing Lab"
        description="Institutional crisis simulation & portfolio survival analysis"
        icon={<ShieldAlert size={20} className="text-danger" />}
        action={
          <div className="hidden lg:flex items-center gap-2">
            <Badge variant="danger" className="animate-pulse-glow">LIVE</Badge>
            <span className="text-xs text-muted-foreground font-mono">
              {holdings.length} holdings · {result ? `${result.finalAction.action}` : 'Ready'}
            </span>
          </div>
        }
      />

      {loading ? (
        <div className="space-y-6">
          {[1, 2, 3].map(i => (
            <div key={i} className="rounded-2xl border border-border bg-card/40 p-8">
              <div className="space-y-4 animate-pulse">
                <div className="h-6 w-48 bg-border/30 rounded" />
                <div className="h-4 w-96 bg-border/30 rounded" />
                <div className="grid grid-cols-4 gap-4">
                  {Array.from({ length: 4 }).map((_, j) => (
                    <div key={j} className="h-24 bg-border/30 rounded-xl" />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : error && !hasRunSimulation ? (
        <Card>
          <CardContent className="p-8 text-center">
            <AlertTriangle className="w-12 h-12 text-warning mx-auto mb-4" />
            <h3 className="text-lg font-bold text-foreground mb-2">Loading Portfolio</h3>
            <p className="text-sm text-muted-foreground mb-4">{error}</p>
            <div className="flex gap-3 justify-center">
              <Button variant="secondary" onClick={loadData}>Retry</Button>
              <Button variant="primary" onClick={() => {
                setError(null);
                setHoldings(SAMPLE_HOLDINGS);
                setLoading(false);
              }}>
                Use Sample Data
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <ScenarioEngine holdings={holdings} onResult={handleResult} />

          {result && (
            <>
              <div className="flex gap-1.5 overflow-x-auto pb-2 no-scrollbar">
                {sections.map(s => (
                  <button
                    key={s.id}
                    onClick={() => setActiveSection(activeSection === s.id ? "all" : s.id)}
                    className={`shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-mono font-bold border transition-all ${
                      activeSection === s.id
                        ? 'bg-primary/10 border-primary/30 text-primary'
                        : activeSection === 'all'
                        ? 'bg-card border-border/50 text-muted-foreground'
                        : 'bg-card border-border/30 text-muted-foreground/60'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {activeSection === "all" || activeSection === "damage" ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className={activeSection === "all" ? "" : "lg:col-span-2"}>
                    {(() => {
                      const scConfig: ChartCardConfig = {
                        chartId: "stress-damage",
                        chartType: "stress-test-chart",
                        title: "Damage Simulation",
                        currentValue: result.simulation?.totalLoss || 0,
                        totalValue: result.simulation?.totalPortfolioValue || 1,
                        dataPoints: result.simulation?.scenarios?.length || 0,
                        labels: result.simulation?.scenarios?.map((s: any) => s.name) || [],
                        values: result.simulation?.scenarios?.map((s: any) => s.lossPercent || 0) || [],
                      };
                      return (
                        <ChartCard config={scConfig} portfolio={chartPortfolio} className="card-chart">
                          <DamageSimulator data={result.simulation} />
                        </ChartCard>
                      );
                    })()}
                  </div>
                  {activeSection === "all" && (
                    <CrisisTimeline data={result.crisisTimeline} />
                  )}
                </div>
              ) : null}

              {activeSection === "all" || activeSection === "recovery" ? (
                <RecoveryIntelligence
                  recovery={result.recovery}
                  timeline={result.crisisTimeline}
                />
              ) : null}

              {activeSection === "all" || activeSection === "survival" ? (
                (() => {
                  const survConfig: ChartCardConfig = {
                    chartId: "stress-survival",
                    chartType: "gauge",
                    title: "Survival Score",
                    currentValue: result.survivalScore?.overall || 0,
                    metricName: "Survival Score",
                    dataPoints: 5,
                  };
                  return (
                    <ChartCard config={survConfig} portfolio={chartPortfolio} className="card-analytics">
                      <SurvivalScore data={result.survivalScore} />
                    </ChartCard>
                  );
                })()
              ) : null}

              {activeSection === "all" || activeSection === "defense" ? (
                <DefenseCenter
                  actions={result.defenseActions}
                  defensiveAssets={result.defensiveAssets}
                  hedgeSimulation={result.hedgeSimulation}
                />
              ) : null}

              {activeSection === "all" || activeSection === "blackswan" ? (
                <BlackSwanDetector
                  blackSwan={result.blackSwan}
                  weakness={result.weakness}
                  correlation={result.correlation}
                />
              ) : null}

              {activeSection === "all" || activeSection === "sectors" ? (
                <SectorShockMatrix data={result.sectorShocks} />
              ) : null}

              {activeSection === "all" || activeSection === "replay" ? (
                (() => {
                  const replayConfig: ChartCardConfig = {
                    chartId: "stress-replay",
                    chartType: "line",
                    title: "Historical Replay",
                    currentValue: result.historicalReplays?.length || 0,
                    dataPoints: result.historicalReplays?.length || 0,
                  };
                  return (
                    <ChartCard config={replayConfig} portfolio={chartPortfolio} className="card-chart">
                      <HistoricalReplay data={result.historicalReplays} />
                    </ChartCard>
                  );
                })()
              ) : null}

              {activeSection === "all" || activeSection === "stress" ? (
                (() => {
                  const stressConfig: ChartCardConfig = {
                    chartId: "stress-meter",
                    chartType: "gauge",
                    title: "Market Stress Meter",
                    currentValue: result.marketStress?.level || 0,
                    metricName: "Market Stress",
                    dataPoints: 10,
                  };
                  return (
                    <ChartCard config={stressConfig} portfolio={chartPortfolio} className="card-analytics">
                      <MarketStressMeter
                        marketStress={result.marketStress}
                        panicIndicator={result.panicIndicator}
                      />
                    </ChartCard>
                  );
                })()
              ) : null}

              {activeSection === "all" || activeSection === "timeline" ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <CrisisTimeline data={result.crisisTimeline} />
                </div>
              ) : null}

              {activeSection === "all" || activeSection === "action" ? (
                <FinalAction data={result.finalAction} />
              ) : null}
            </>
          )}

          {!hasRunSimulation && !error && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative overflow-hidden rounded-2xl border border-dashed border-primary/30 bg-gradient-to-br from-primary/5 via-deep to-primary/5 p-12 text-center"
            >
              <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
              <Activity className="w-16 h-16 text-primary/60 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-foreground mb-2">Ready for Crisis Simulation</h2>
              <p className="text-muted-foreground max-w-lg mx-auto">
                Select a crash scenario above and run the simulation to see how your portfolio
                would survive extreme market conditions. All calculations use real sector betas,
                historical crash data, and portfolio composition analysis.
              </p>
            </motion.div>
          )}
        </>
      )}
    </PageContainer>
  );
}
