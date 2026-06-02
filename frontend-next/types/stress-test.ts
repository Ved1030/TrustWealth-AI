export interface Holding {
  symbol: string;
  name: string;
  sector: string;
  quantity: number;
  avgPrice: number;
  ltp: number;
  change: number;
  weight: number;
}

export interface PortfolioSummary {
  totalValue: number;
  totalInvested: number;
  totalPnL: number;
  holdings: Holding[];
  sectorExposure: Record<string, number>;
}

export interface CrashScenario {
  id: string;
  name: string;
  severity: number;
  description: string;
}

export interface SimulationParams {
  portfolioName: string;
  scenario: CrashScenario;
  severity: number;
  duration: number;
}

export interface SimulationResult {
  expectedLoss: number;
  expectedLossPercent: number;
  estimatedDrawdown: number;
  recoveryTime: number;
  survivalProbability: number;
  aiConfidence: number;
  defensiveRating: number;
  portfolioBefore: number;
  portfolioAfter: number;
  sectorDamage: Record<string, { before: number; after: number; damage: number }>;
  topLosers: { symbol: string; name: string; loss: number; sector: string }[];
  resilientHoldings: { symbol: string; name: string; loss: number; sector: string }[];
  damageCascade: { from: string; to: string; severity: number }[];
  waterfallData: { name: string; value: number; isLoss: boolean }[];
}

export interface RecoveryData {
  recoveryMonths: number;
  historicalProbability: number;
  fastestRecovery: { symbol: string; name: string; months: number; sector: string }[];
  strongestSectors: { sector: string; reboundStrength: number }[];
  reboundConfidence: number;
}

export interface DefenseAction {
  action: string;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  riskReduction: number;
  expectedImprovement: number;
  detail: string;
}

export interface SurvivalScoreData {
  score: number;
  level: 'Fortress' | 'Stable' | 'Vulnerable' | 'Critical';
  factors: {
    diversification: number;
    liquidity: number;
    beta: number;
    volatility: number;
    concentration: number;
    sectorRisk: number;
    correlationRisk: number;
    drawdownHistory: number;
  };
}

export interface BlackSwanData {
  concentrationBubbles: { sector: string; severity: number; impact: string }[];
  sectorDependency: { sector: string; dependency: number; risk: string }[];
  overvaluedSectors: { sector: string; overvaluation: number; warning: string }[];
  exportDependency: { sector: string; exportExposure: number; risk: string }[];
  leverageExposure: { sector: string; leverage: number; risk: string }[];
  geopoliticalSensitivity: { sector: string; sensitivity: number; risk: string }[];
  warningSeverity: 'low' | 'medium' | 'high' | 'critical';
  impactedHoldings: string[];
  confidenceScore: number;
}

export interface SectorShockData {
  sector: string;
  recessionSurvival: number;
  inflationSensitivity: number;
  crashVulnerability: number;
  recoveryStrength: number;
}

export interface HistoricalReplay {
  event: string;
  year: number;
  drawdown: number;
  recoveryTimeline: number;
  peakDamage: number;
  recoveryDate: string;
  timelineData: { month: number; value: number }[];
}

export interface MarketStressData {
  vixEquivalent: number;
  volatility: number;
  bondYields: number;
  liquidity: number;
  inflation: number;
  indexMomentum: number;
  panicProbability: number;
  crashProbability: number;
  fearLevel: 'Extreme Fear' | 'Fear' | 'Neutral' | 'Greed' | 'Extreme Greed';
  marketStressLevel: 'Normal' | 'Elevated' | 'High' | 'Extreme';
}

export interface WeaknessData {
  overconcentration: { detected: boolean; detail: string; severity: string };
  highBeta: { detected: boolean; detail: string; severity: string };
  lowLiquidity: { detected: boolean; detail: string; severity: string };
  correlatedHoldings: { detected: boolean; detail: string; severity: string };
  unstableSectors: { detected: boolean; detail: string; severity: string };
  insights: string[];
}

export interface CrisisTimelineData {
  day1: { portfolioValue: number; recovery: number; volatility: number; damageStabilization: number };
  week1: { portfolioValue: number; recovery: number; volatility: number; damageStabilization: number };
  month1: { portfolioValue: number; recovery: number; volatility: number; damageStabilization: number };
  month3: { portfolioValue: number; recovery: number; volatility: number; damageStabilization: number };
  month6: { portfolioValue: number; recovery: number; volatility: number; damageStabilization: number };
  timelineChart: { label: string; value: number; recovery: number }[];
}

export interface DefensiveAsset {
  name: string;
  symbol: string;
  expectedResilience: number;
  hedgeEfficiency: number;
  rotationProbability: number;
}

export interface CorrelationData {
  pairs: { a: string; b: string; correlation: number; sectorA: string; sectorB: string }[];
  diversificationScore: number;
  sectorDependency: { sector: string; dependencies: string[]; strength: number }[];
  networkData: { nodes: { id: string; sector: string; value: number }[]; links: { source: string; target: string; value: number }[] };
}

export interface HedgeSimulation {
  assetName: string;
  allocation: number;
  reducedDrawdown: number;
  improvedSurvivalScore: number;
  lowerVolatility: number;
  improvedRecovery: number;
  beforeAfter: { metric: string; before: number; after: number; unit: string }[];
}

export interface PanicIndicatorData {
  fiiSelling: number;
  unusualOptionsActivity: number;
  volumeSpikes: number;
  marketFear: number;
  panicScore: number;
  institutionalSentiment: 'Bullish' | 'Neutral' | 'Bearish' | 'Panic';
  liquidityStress: number;
}

export interface FinalAction {
  action: 'SAFE' | 'DEFEND' | 'REDUCE RISK' | 'HEDGE NOW' | 'HIGH ALERT';
  color: string;
  bgColor: string;
  message: string;
  score: number;
}

export interface StressTestResult {
  portfolio: PortfolioSummary;
  simulation: SimulationResult;
  recovery: RecoveryData;
  defenseActions: DefenseAction[];
  survivalScore: SurvivalScoreData;
  blackSwan: BlackSwanData;
  sectorShocks: SectorShockData[];
  historicalReplays: HistoricalReplay[];
  marketStress: MarketStressData;
  weakness: WeaknessData;
  crisisTimeline: CrisisTimelineData;
  defensiveAssets: DefensiveAsset[];
  correlation: CorrelationData;
  hedgeSimulation: HedgeSimulation;
  panicIndicator: PanicIndicatorData;
  finalAction: FinalAction;
}
