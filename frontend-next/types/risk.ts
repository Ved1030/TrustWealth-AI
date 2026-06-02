export interface CommandCenterData {
  volatility: number;
  defensive_score: number;
  beta: number;
  var_95: { historical: number; parametric: number; cvar: number };
  max_drawdown: number;
  current_drawdown: number;
  sharpe_ratio: number;
  sortino_ratio: number;
  downside_deviation: number;
  total_value: number;
  risk_classification: string;
  stability_score: number;
}

export interface HoldingWeight {
  symbol: string;
  quantity: number;
  avg_price: number;
  sector: string;
  weight: number;
}

export interface ExposureData {
  sector_exposure: Record<string, number>;
  concentration: {
    hhi: number;
    top_holding: number;
    top3: number;
    effective_n: number;
  };
  holdings: HoldingWeight[];
}

export interface CrashProbabilityData {
  "7d": number;
  "30d": number;
  tail_risk: number;
  vol_ratio: number;
}

export interface DrawdownData {
  max_drawdown: number;
  current_drawdown: number;
}

export interface ScenarioData {
  scenario: string;
  expected_loss: number;
  severity: string;
}

export interface LiquidityHolding {
  avg_volume: number;
  avg_traded_value_cr: number;
  liquidity_score: number;
}

export interface LiquidityData {
  holdings: Record<string, LiquidityHolding>;
  portfolio_liquidity: number;
}

export interface CorrelationPair {
  key: string;
  value: number;
}

export type CorrelationMatrix = Record<string, Record<string, number>>;

export interface TimelinePoint {
  date: string;
  volatility: number;
  drawdown: number;
}

export interface WeaknessItem {
  type: string;
  severity: string;
  detail: string;
}

export interface BlackSwanData {
  tail_risk: number;
  max_loss_1y: number;
  extreme_probability: number;
  threshold_1pct: number;
}

export interface VolatilityShockData {
  current_volatility: number;
  shocked_volatility: number;
  var_increase: number;
  instability_score: number;
}

export interface OptimizerPoint {
  weights: Record<string, number>;
  return: number;
  volatility: number;
  sharpe?: number;
}

export interface OptimizerData {
  sharpe: OptimizerPoint | null;
  min_var: OptimizerPoint | null;
}

export interface HedgeItem {
  strategy: string;
  detail: string;
  priority: string;
}

export interface MarketStressData {
  vix_equivalent: number;
  market_breadth: number;
  sector_weakness: number;
  momentum_breakdown: number;
  liquidity_tightening: number;
}

export interface SurvivalData {
  recession: number;
  crash: number;
  bear_market: number;
  liquidity_freeze: number;
}

export interface RiskInsight {
  type: string;
  message: string;
}

export interface RiskAnalysis {
  insights?: RiskInsight[];
  command_center: CommandCenterData;
  exposure: ExposureData;
  crash_probability: CrashProbabilityData;
  drawdown: DrawdownData;
  scenarios: Record<string, ScenarioData>;
  liquidity: LiquidityData;
  correlation: Record<string, number>;
  correlation_matrix: CorrelationMatrix;
  risk_timeline: TimelinePoint[];
  weakness: WeaknessItem[];
  black_swan: BlackSwanData;
  volatility_shock: VolatilityShockData;
  optimizer: OptimizerData;
  hedge: HedgeItem[];
  market_stress: MarketStressData;
  survival: SurvivalData;
}
