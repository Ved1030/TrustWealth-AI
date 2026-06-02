"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Shield } from "lucide-react";
import { PageContainer, SectionHeader } from "@/components/layout/PageContainer";
import { ChartCard } from "@/components/charts/ChartCard";
import type { ChartCardConfig, ChartCardPortfolio } from "@/components/charts/ChartCard";
import { TrustScoreEngine } from "@/components/trust/TrustScoreEngine";
import { TrustPillarsMatrix } from "@/components/trust/TrustPillarsMatrix";
import { TrustTimeline } from "@/components/trust/TrustTimeline";
import { RedFlagDetection } from "@/components/trust/RedFlagDetection";
import { TrustExplanationPanel } from "@/components/trust/TrustExplanationPanel";
import { InstitutionalConfidence } from "@/components/trust/InstitutionalConfidence";
import { TrustHeatmap } from "@/components/trust/TrustHeatmap";
import { ManipulationRiskScore } from "@/components/trust/ManipulationRisk";
import { ReliabilityEngine } from "@/components/trust/ReliabilityEngine";
import { TrustForecast } from "@/components/trust/TrustForecast";
import { PortfolioTrustAnalysis } from "@/components/trust/PortfolioTrustAnalysis";
import { TrustComparisonTerminal } from "@/components/trust/TrustComparisonTerminal";
import { TrustAuditFeed } from "@/components/trust/TrustAuditFeed";
import { TrustScoreSimulator } from "@/components/trust/TrustScoreSimulator";
import { CrisisSurvival } from "@/components/trust/CrisisSurvival";
import { ESGTrustLayer } from "@/components/trust/ESGTrustLayer";
import { getTrustComparison } from "@/services/trust";
import { getRecommendations } from "@/services/recommendations";
import type { SignalItem } from "@/services/recommendations";
import type {
  TrustScore, TrustPillar, RedFlag, TrustExplanation, InstitutionalData,
  TrustHeatmapItem, ManipulationRisk, ReliabilityScore, TrustForecast as TrustForecastType,
  PortfolioTrustAnalysis as PortfolioTrustType, TrustComparison, AuditEvent,
  CrisisSurvival as CrisisSurvivalType, ESGScore,
} from "@/types/trust";

const SAMPLE_TRUST_SCORE: TrustScore = { overall: 82, grade: "trusted", confidence: 88, trend: 5, classification: "Institutional Grade" };

const SAMPLE_PILLARS: TrustPillar[] = [
  { name: "Financial Strength", score: 85, trend: "up", explanation: "Strong balance sheet with low debt-to-equity", aiReasoning: "Consistent revenue growth and healthy margins" },
  { name: "Governance Trust", score: 78, trend: "up", explanation: "High board independence and transparency", aiReasoning: "Regular board meetings and clear reporting" },
  { name: "Earnings Reliability", score: 72, trend: "stable", explanation: "Stable earnings with minor quarterly variations", aiReasoning: "Earnings beat estimates 6/8 quarters" },
  { name: "Market Stability", score: 68, trend: "down", explanation: "Moderate volatility exposure", aiReasoning: "Beta of 1.2 with sector correlation" },
  { name: "Institutional Confidence", score: 80, trend: "up", explanation: "Rising FII and DII participation", aiReasoning: "Institutional holding up 3% this quarter" },
  { name: "AI Confidence", score: 88, trend: "up", explanation: "High AI model confidence in trust assessment", aiReasoning: "All trust indicators aligned positively" },
  { name: "Transparency", score: 75, trend: "stable", explanation: "Good disclosure practices and audit quality", aiReasoning: "Timely filing of quarterly results" },
  { name: "Crisis Resistance", score: 70, trend: "up", explanation: "Strong liquidity buffers and low leverage", aiReasoning: "Debt-to-equity below industry average" },
];

const SAMPLE_TIMELINE = [
  { date: "Jan 2025", score: 72, event: "Initial assessment" },
  { date: "Mar 2025", score: 75, event: "Debt reduced" },
  { date: "Jun 2025", score: 73, event: "Market volatility spike" },
  { date: "Sep 2025", score: 78, event: "Earnings quality improved" },
  { date: "Dec 2025", score: 80, event: "Governance upgrade" },
  { date: "Mar 2026", score: 82, event: "Institutional buying increased" },
];

const SAMPLE_RED_FLAGS: RedFlag[] = [
  { id: "rf1", type: "Accounting Irregularity", description: "Revenue recognition pattern deviates from industry norms by 12%", severity: "medium", aiConfidence: 82, impact: 8 },
  { id: "rf2", type: "Abnormal Volatility", description: "30-day volatility spike of 18% above historical average", severity: "low", aiConfidence: 65, impact: 4 },
  { id: "rf3", type: "Insider Selling", description: "Promoter entity sold 2.1% stake over last 3 months", severity: "high", aiConfidence: 91, impact: 14 },
  { id: "rf4", type: "Debt Spike", description: "Long-term debt increased 25% in last quarter", severity: "medium", aiConfidence: 88, impact: 10 },
];

const SAMPLE_EXPLANATIONS: TrustExplanation[] = [
  { reason: "Institutional buying increased by 3.2% this quarter", type: "positive", impact: 5 },
  { reason: "Cash flow from operations improved 18% year-over-year", type: "positive", impact: 4 },
  { reason: "Governance quality upgraded by rating agency", type: "positive", impact: 3 },
  { reason: "Q3 earnings missed estimates by 2%, within tolerance", type: "neutral", impact: -1 },
];

const SAMPLE_INSTITUTIONAL: InstitutionalData = { fiiActivity: 3.2, diiActivity: 1.8, promoterHoldingChange: -0.5, institutionalAccumulation: 2.5, smartMoneyConfidence: 76 };

const SAMPLE_HEATMAP: TrustHeatmapItem[] = [
  { sector: "Banking", companies: [{ name: "HDFCBANK", trustScore: 85, grade: "elite" }, { name: "ICICIBANK", trustScore: 78, grade: "trusted" }, { name: "AXISBANK", trustScore: 72, grade: "trusted" }] },
  { sector: "IT Services", companies: [{ name: "TCS", trustScore: 88, grade: "elite" }, { name: "INFY", trustScore: 82, grade: "trusted" }, { name: "WIPRO", trustScore: 70, grade: "moderate" }] },
  { sector: "Energy", companies: [{ name: "RELIANCE", trustScore: 76, grade: "trusted" }, { name: "ONGC", trustScore: 74, grade: "trusted" }, { name: "BPCL", trustScore: 65, grade: "moderate" }] },
  { sector: "Pharma", companies: [{ name: "SUNPHARMA", trustScore: 62, grade: "moderate" }, { name: "DRREDDY", trustScore: 58, grade: "moderate" }] },
];

const SAMPLE_MANIPULATION: ManipulationRisk = { probability: "low", factors: ["No unusual volume patterns detected", "Price movement correlates with sector", "Normal bid-ask spread", "Order flow appears organic"], aiConfidence: 86 };

const SAMPLE_RELIABILITY: ReliabilityScore = { fiveYearConsistency: 82, earningsStability: 75, dividendConsistency: 90, businessSurvivability: 78, longTermStrength: 80 };

const SAMPLE_FORECAST: TrustForecastType = { currentScore: 82, forecast6Months: 84, forecast1Year: 79, trend: "improving" };

const SAMPLE_PORTFOLIO_TRUST: PortfolioTrustType = { overallScore: 72, weakestHoldings: [{ symbol: "WIPRO", trustScore: 58, issue: "Earnings volatility" }, { symbol: "BPCL", trustScore: 55, issue: "Debt increase" }], riskyExposure: 15, concentrationRisks: ["40% in IT sector", "Single stock >8% weight"] };

const SAMPLE_AUDIT_EVENTS: AuditEvent[] = [
  { id: "a1", type: "upgrade", message: "Debt-to-equity improved to 0.45 - trust score +3", timestamp: new Date(Date.now() - 3600000).toISOString(), severity: "low" },
  { id: "a2", type: "alert", message: "Insider selling detected - promoter sold 0.8% stake", timestamp: new Date(Date.now() - 7200000).toISOString(), severity: "medium" },
  { id: "a3", type: "change", message: "Earnings volatility increased 5% - monitoring triggered", timestamp: new Date(Date.now() - 14400000).toISOString(), severity: "low" },
  { id: "a4", type: "downgrade", message: "Sector concentration risk exceeded 35% threshold", timestamp: new Date(Date.now() - 28800000).toISOString(), severity: "medium" },
  { id: "a5", type: "upgrade", message: "Institutional confidence score improved to 76/100", timestamp: new Date(Date.now() - 57600000).toISOString(), severity: "low" },
];

const SAMPLE_CRISIS: CrisisSurvivalType = { recessionSurvivability: 82, crashResistance: 74, bankruptcyRisk: 12, financialEndurance: 78 };

const SAMPLE_ESG: ESGScore = { overall: 74, environment: 68, social: 72, governance: 82, sustainability: 70 };

const STOCK_OPTIONS_SYMBOLS = [
  "TCS","INFY","RELIANCE","HDFCBANK","ICICIBANK","SBIN","BHARTIARTL","ITC","LT",
  "AXISBANK","KOTAKBANK","MARUTI","SUNPHARMA","TITAN","BAJFINANCE","WIPRO",
  "ONGC","NTPC","ADANIENT","ADANIPORTS","BAJAJFINSV","HINDUNILVR","TATAMOTORS",
  "TATASTEEL","JSWSTEEL","TECHM","COALINDIA","DIVISLAB","DRREDDY","CIPLA",
  "APOLLOHOSP","EICHERMOT","HEROMOTOCO","M&M","TATACONSUM","SBILIFE","HCLTECH",
  "BRITANNIA","POWERGRID","ASIANPAINT","AAPL","MSFT","GOOGL","AMZN","META",
  "TSLA","NVDA","NFLX","BTC-USD","ETH-USD",
];

export default function TrustPage() {
  const [comparison, setComparison] = useState<TrustComparison | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | undefined>(undefined);
  const [stockOptions, setStockOptions] = useState<{symbol: string; name: string}[]>([]);
  const fetchIdRef = useRef(0);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchComparison = useCallback(async (a: string, b: string) => {
    const id = ++fetchIdRef.current;
    if (debounceRef.current) clearTimeout(debounceRef.current);

    console.debug(`[TrustPage] queue comparison: ${a} vs ${b} (id=${id})`);
    setComparison(undefined);
    setError(undefined);
    setLoading(true);

    debounceRef.current = setTimeout(async () => {
      console.debug(`[TrustPage] fetching comparison: ${a} vs ${b} (id=${id})`);
      try {
        const resp = await getTrustComparison(a, b);
        if (id !== fetchIdRef.current) return;
        console.debug(`[TrustPage] response received for ${a} vs ${b}:`, resp);
        if (resp.success && resp.data) {
          console.debug(`[TrustPage] metrics count: ${resp.data.metrics?.length}`);
          console.debug(`[TrustPage] winner: ${resp.data.winner}, summary: ${resp.data.aiSummary}`);
          setComparison(resp.data);
        } else {
          setError(resp.message || "No comparison data returned");
        }
      } catch (err: any) {
        if (id === fetchIdRef.current) {
          const msg = err?.message || "Failed to load comparison";
          console.error(`[TrustPage] comparison failed:`, msg, err);
          setError(msg);
        }
      } finally {
        if (id === fetchIdRef.current) {
          setLoading(false);
        }
      }
    }, 150);
  }, []);

  useEffect(() => {
    fetchComparison("TCS", "INFY");
    getRecommendations().then(resp => {
      if (resp?.data?.length) {
        setStockOptions(resp.data.map((r: SignalItem) => ({ symbol: r.symbol, name: r.company_name })));
      }
    }).catch(() => {
      setStockOptions(STOCK_OPTIONS_SYMBOLS.map(s => ({ symbol: s, name: s })));
    });
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [fetchComparison]);

  const handleCompare = useCallback((a: string, b: string) => {
    fetchComparison(a, b);
  }, [fetchComparison]);

  const chartPortfolio: ChartCardPortfolio = { holdings: [], riskReport: { risk_score: 82, health_score: 75, diversification_score: 70, portfolio_grade: "B+" }, trustReport: { trust_score: 82 } };

  const trustScoreConfig: ChartCardConfig = {
    chartId: "trust-score",
    chartType: "trust-score-chart",
    title: "Trust Score Engine",
    currentValue: SAMPLE_TRUST_SCORE.overall,
    metricName: "Trust Score",
    dataPoints: 6,
  };

  const trustPillarsConfig: ChartCardConfig = {
    chartId: "trust-pillars",
    chartType: "radar",
    title: "Trust Pillars Matrix",
    currentValue: SAMPLE_PILLARS.reduce((s, p) => s + p.score, 0) / SAMPLE_PILLARS.length,
    dataPoints: SAMPLE_PILLARS.length,
    labels: SAMPLE_PILLARS.map(p => p.name),
    values: SAMPLE_PILLARS.map(p => p.score),
  };

  const trustTimelineConfig: ChartCardConfig = {
    chartId: "trust-timeline",
    chartType: "line",
    title: "Trust Timeline",
    currentValue: SAMPLE_TIMELINE[SAMPLE_TIMELINE.length - 1]?.score || 82,
    previousValue: SAMPLE_TIMELINE[0]?.score || 72,
    dataPoints: SAMPLE_TIMELINE.length,
  };

  const redFlagConfig: ChartCardConfig = {
    chartId: "trust-red-flags",
    chartType: "bar",
    title: "Red Flag Detection",
    currentValue: SAMPLE_RED_FLAGS.length,
    dataPoints: SAMPLE_RED_FLAGS.length,
    labels: SAMPLE_RED_FLAGS.map(f => f.type),
    values: SAMPLE_RED_FLAGS.map(f => f.impact),
  };

  const heatmapConfig: ChartCardConfig = {
    chartId: "trust-heatmap",
    chartType: "heatmap",
    title: "Trust Heatmap",
    currentValue: SAMPLE_HEATMAP.length,
    dataPoints: SAMPLE_HEATMAP.reduce((s, r) => s + r.companies.length, 0),
  };

  const trustForecastConfig: ChartCardConfig = {
    chartId: "trust-forecast",
    chartType: "line",
    title: "Trust Forecast",
    currentValue: SAMPLE_FORECAST.currentScore,
    dataPoints: 3,
  };

  const portfolioTrustConfig: ChartCardConfig = {
    chartId: "portfolio-trust",
    chartType: "trust-score-chart",
    title: "Portfolio Trust Analysis",
    currentValue: SAMPLE_PORTFOLIO_TRUST.overallScore,
    metricName: "Portfolio Trust Score",
    dataPoints: SAMPLE_PORTFOLIO_TRUST.weakestHoldings.length,
  };

  const crisisConfig: ChartCardConfig = {
    chartId: "crisis-survival",
    chartType: "gauge",
    title: "Crisis Survival",
    currentValue: SAMPLE_CRISIS.recessionSurvivability,
    metricName: "Crisis Resilience",
    dataPoints: 4,
  };

  const esgConfig: ChartCardConfig = {
    chartId: "esg-score",
    chartType: "gauge",
    title: "ESG Trust Layer",
    currentValue: SAMPLE_ESG.overall,
    metricName: "ESG Score",
    dataPoints: 5,
  };

  return (
    <PageContainer>
      <SectionHeader
        title="AI Investment Trust Intelligence"
        description="AI-powered due diligence, governance analysis, and investment credibility engine"
        icon={<Shield size={20} className="text-primary" />}
      />

      <ChartCard config={trustScoreConfig} portfolio={chartPortfolio} className="card-analytics">
        <TrustScoreEngine score={SAMPLE_TRUST_SCORE} />
      </ChartCard>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <ChartCard config={trustPillarsConfig} portfolio={chartPortfolio} className="card-chart">
            <TrustPillarsMatrix pillars={SAMPLE_PILLARS} />
          </ChartCard>
        </div>
        <div className="space-y-4">
          <ChartCard config={trustTimelineConfig} portfolio={chartPortfolio} className="card-analytics">
            <TrustTimeline data={SAMPLE_TIMELINE} />
          </ChartCard>
          <ChartCard config={trustForecastConfig} portfolio={chartPortfolio} className="card-analytics">
            <TrustForecast data={SAMPLE_FORECAST} />
          </ChartCard>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard config={redFlagConfig} portfolio={chartPortfolio} className="card-analytics">
          <RedFlagDetection flags={SAMPLE_RED_FLAGS} />
        </ChartCard>
        <div className="space-y-4">
          <TrustExplanationPanel explanations={SAMPLE_EXPLANATIONS} />
          <InstitutionalConfidence data={SAMPLE_INSTITUTIONAL} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <ChartCard config={heatmapConfig} portfolio={chartPortfolio} className="card-chart">
          <TrustHeatmap data={SAMPLE_HEATMAP} />
        </ChartCard>
        <ManipulationRiskScore data={SAMPLE_MANIPULATION} />
        <ReliabilityEngine data={SAMPLE_RELIABILITY} />
      </div>

      <ChartCard config={portfolioTrustConfig} portfolio={chartPortfolio} className="card-analytics">
        <PortfolioTrustAnalysis data={SAMPLE_PORTFOLIO_TRUST} />
      </ChartCard>

      <TrustComparisonTerminal comparison={comparison} onCompare={handleCompare} stocks={stockOptions.length > 0 ? stockOptions : undefined} loading={loading} error={error} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <TrustScoreSimulator />
        </div>
        <div className="space-y-4">
          <ChartCard config={crisisConfig} portfolio={chartPortfolio} className="card-analytics">
            <CrisisSurvival data={SAMPLE_CRISIS} />
          </ChartCard>
          <ChartCard config={esgConfig} portfolio={chartPortfolio} className="card-analytics">
            <ESGTrustLayer data={SAMPLE_ESG} />
          </ChartCard>
        </div>
      </div>

      <TrustAuditFeed events={SAMPLE_AUDIT_EVENTS} />
    </PageContainer>
  );
}
