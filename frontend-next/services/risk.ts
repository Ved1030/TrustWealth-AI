import api from "./api";
import type {
  CommandCenterData, ExposureData, CrashProbabilityData,
  ScenarioData, LiquidityData, CorrelationMatrix,
  TimelinePoint, WeaknessItem, BlackSwanData,
  VolatilityShockData, OptimizerData, HedgeItem,
  MarketStressData, SurvivalData, DrawdownData,
  RiskAnalysis,
} from "../types/risk";

export async function getCommandCenter(): Promise<CommandCenterData> {
  const res = await api.get("/risk/command-center");
  return res.data;
}

export async function getExposure(): Promise<ExposureData> {
  const res = await api.get("/risk/exposure");
  return res.data;
}

export async function getCrashProbability(): Promise<CrashProbabilityData> {
  const res = await api.get("/risk/crash-probability");
  return res.data;
}

export async function postDrawdown(scenario: string = "2008_crisis"): Promise<{ expected_loss: number; severity: string; current_drawdown: number; max_drawdown: number }> {
  const res = await api.post(`/risk/drawdown?scenario=${scenario}`);
  return res.data;
}

export async function postScenario(scenario: string = "2008_crisis"): Promise<ScenarioData> {
  const res = await api.post(`/risk/scenario?scenario=${scenario}`);
  return res.data;
}

export async function getHedge(): Promise<HedgeItem[]> {
  const res = await api.get("/risk/hedge");
  return res.data;
}

export async function getLiquidity(): Promise<LiquidityData> {
  const res = await api.get("/risk/liquidity");
  return res.data;
}

export async function getCorrelation(): Promise<{ correlation_matrix: CorrelationMatrix; top_pairs: Record<string, number> }> {
  const res = await api.get("/risk/correlation");
  return res.data;
}

export async function getTimeline(): Promise<TimelinePoint[]> {
  const res = await api.get("/risk/timeline");
  return res.data;
}

export async function getWeakness(): Promise<WeaknessItem[]> {
  const res = await api.get("/risk/weakness");
  return res.data;
}

export async function getBlackSwan(): Promise<BlackSwanData> {
  const res = await api.get("/risk/black-swan");
  return res.data;
}

export async function postVolatilityShock(multiplier: number = 2.0): Promise<VolatilityShockData> {
  const res = await api.post(`/risk/volatility-shock?multiplier=${multiplier}`);
  return res.data;
}

export async function getOptimizer(): Promise<OptimizerData> {
  const res = await api.get("/risk/optimizer");
  return res.data;
}

export async function getStressRadar(): Promise<MarketStressData> {
  const res = await api.get("/risk/stress-radar");
  return res.data;
}

export async function getSurvival(): Promise<SurvivalData> {
  const res = await api.get("/risk/survival");
  return res.data;
}

export async function getInsights(): Promise<any[]> {
  const res = await api.get("/risk/insights");
  return res.data;
}

export async function getRisk(symbol: string): Promise<any> {
  const res = await api.get(`/risk/${symbol}`);
  return res.data;
}

export async function getFullAnalysis(): Promise<RiskAnalysis> {
  const [cc, exp, crash, dd, liquidity, corr, timeline, weakness, bs, volShock, opt, hedge, stress, surv] = await Promise.all([
    getCommandCenter(),
    getExposure(),
    getCrashProbability(),
    postDrawdown(),
    getLiquidity(),
    getCorrelation(),
    getTimeline(),
    getWeakness(),
    getBlackSwan(),
    postVolatilityShock(),
    getOptimizer(),
    getHedge(),
    getStressRadar(),
    getSurvival(),
  ]);
  return {
    command_center: cc,
    exposure: exp,
    crash_probability: crash,
    drawdown: dd,
    scenarios: {},
    liquidity,
    correlation: corr.top_pairs,
    correlation_matrix: corr.correlation_matrix,
    risk_timeline: timeline,
    weakness,
    black_swan: bs,
    volatility_shock: volShock,
    optimizer: opt,
    hedge,
    market_stress: stress,
    survival: surv,
  };
}
