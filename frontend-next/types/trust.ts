export type TrustGrade = "elite" | "trusted" | "moderate" | "risky" | "unstable";
export type PillarName =
  | "Financial Strength"
  | "Governance Trust"
  | "Earnings Reliability"
  | "Market Stability"
  | "Institutional Confidence"
  | "AI Confidence"
  | "Transparency"
  | "Crisis Resistance";
export type Severity = "critical" | "high" | "medium" | "low";

export interface TrustPillar {
  name: PillarName;
  score: number;
  trend: "up" | "down" | "stable";
  explanation: string;
  aiReasoning: string;
}

export interface TrustScore {
  overall: number;
  grade: TrustGrade;
  confidence: number;
  trend: number;
  classification: string;
}

export interface RedFlag {
  id: string;
  type: string;
  description: string;
  severity: Severity;
  aiConfidence: number;
  impact: number;
}

export interface TrustExplanation {
  reason: string;
  type: "positive" | "negative" | "neutral";
  impact: number;
}

export interface InstitutionalData {
  fiiActivity: number;
  diiActivity: number;
  promoterHoldingChange: number;
  institutionalAccumulation: number;
  smartMoneyConfidence: number;
}

export interface TrustHeatmapItem {
  sector: string;
  companies: { name: string; trustScore: number; grade: TrustGrade }[];
}

export interface ManipulationRisk {
  probability: "low" | "moderate" | "high";
  factors: string[];
  aiConfidence: number;
}

export interface ReliabilityScore {
  fiveYearConsistency: number;
  earningsStability: number;
  dividendConsistency: number;
  businessSurvivability: number;
  longTermStrength: number;
}

export interface TrustForecast {
  currentScore: number;
  forecast6Months: number;
  forecast1Year: number;
  trend: "improving" | "stable" | "declining";
}

export interface PortfolioTrustAnalysis {
  overallScore: number;
  weakestHoldings: { symbol: string; trustScore: number; issue: string }[];
  riskyExposure: number;
  concentrationRisks: string[];
}

export interface ComparisonMetric {
  label: string;
  a: number;
  b: number;
  higherBetter: boolean;
}

export interface TrustComparison {
  symbolA: string;
  symbolB: string;
  metrics: ComparisonMetric[];
  winner: string;
  aiSummary: string;
}

export interface AuditEvent {
  id: string;
  type: "upgrade" | "downgrade" | "alert" | "warning" | "change";
  message: string;
  timestamp: string;
  severity: Severity;
}

export interface CrisisSurvival {
  recessionSurvivability: number;
  crashResistance: number;
  bankruptcyRisk: number;
  financialEndurance: number;
}

export interface ESGScore {
  overall: number;
  environment: number;
  social: number;
  governance: number;
  sustainability: number;
}

export interface SimulationParams {
  debt: number;
  volatility: number;
  earningsGrowth: number;
  promoterHoldings: number;
}

export interface SimulatedTrustScore {
  trustScore: number;
  reliability: number;
  riskLevel: string;
}
