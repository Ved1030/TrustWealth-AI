import api from "./api";
import type {
  TrustScore,
  TrustPillar,
  RedFlag,
  TrustExplanation,
  InstitutionalData,
  TrustHeatmapItem,
  ManipulationRisk,
  ReliabilityScore,
  TrustForecast,
  PortfolioTrustAnalysis,
  TrustComparison,
  AuditEvent,
  CrisisSurvival,
  ESGScore,
  SimulatedTrustScore,
  SimulationParams,
} from "@/types/trust";

export const getTrustScore = async (symbol?: string): Promise<TrustScore> => {
  const res = await api.get("/trust/score", { params: symbol ? { symbol } : {} });
  return res.data;
};

export const getTrustPillars = async (symbol?: string): Promise<TrustPillar[]> => {
  const res = await api.get("/trust/pillars", { params: symbol ? { symbol } : {} });
  return res.data;
};

export const getTrustTimeline = async (symbol?: string): Promise<any[]> => {
  const res = await api.get("/trust/timeline", { params: symbol ? { symbol } : {} });
  return res.data;
};

export const getRedFlags = async (symbol?: string): Promise<RedFlag[]> => {
  const res = await api.get("/trust/redflags", { params: symbol ? { symbol } : {} });
  return res.data;
};

export const getTrustExplanation = async (symbol?: string): Promise<TrustExplanation[]> => {
  const res = await api.get("/trust/explanation", { params: symbol ? { symbol } : {} });
  return res.data;
};

export const getInstitutionalConfidence = async (symbol?: string): Promise<InstitutionalData> => {
  const res = await api.get("/trust/institutional", { params: symbol ? { symbol } : {} });
  return res.data;
};

export const getTrustHeatmap = async (): Promise<TrustHeatmapItem[]> => {
  const res = await api.get("/trust/heatmap");
  return res.data;
};

export const getManipulationRisk = async (symbol?: string): Promise<ManipulationRisk> => {
  const res = await api.get("/trust/manipulation", { params: symbol ? { symbol } : {} });
  return res.data;
};

export const getReliability = async (symbol?: string): Promise<ReliabilityScore> => {
  const res = await api.get("/trust/reliability", { params: symbol ? { symbol } : {} });
  return res.data;
};

export const getTrustForecast = async (symbol?: string): Promise<TrustForecast> => {
  const res = await api.get("/trust/forecast", { params: symbol ? { symbol } : {} });
  return res.data;
};

export const getPortfolioTrust = async (): Promise<PortfolioTrustAnalysis> => {
  const res = await api.get("/trust/portfolio");
  return res.data;
};

export interface TrustCompareResponse {
  success: boolean;
  data: TrustComparison;
  message?: string;
}

export const getTrustComparison = async (symbolA: string, symbolB: string): Promise<TrustCompareResponse> => {
  const res = await api.get("/trust/compare", {
    params: { symbol_a: symbolA, symbol_b: symbolB },
    timeout: 120000,
  });
  return res;
};

export const getAuditFeed = async (): Promise<AuditEvent[]> => {
  const res = await api.get("/trust/audit-feed");
  return res.data;
};

export const simulateTrustScore = async (params: SimulationParams): Promise<SimulatedTrustScore> => {
  const res = await api.post("/trust/simulate", params);
  return res.data;
};

export const getCrisisSurvival = async (symbol?: string): Promise<CrisisSurvival> => {
  const res = await api.get("/trust/crisis-survival", { params: symbol ? { symbol } : {} });
  return res.data;
};

export const getESG = async (symbol?: string): Promise<ESGScore> => {
  const res = await api.get("/trust/esg", { params: symbol ? { symbol } : {} });
  return res.data;
};

export type { TrustScore, TrustPillar, RedFlag, TrustExplanation, InstitutionalData, TrustHeatmapItem, ManipulationRisk, ReliabilityScore, TrustForecast, PortfolioTrustAnalysis, TrustComparison, AuditEvent, CrisisSurvival, ESGScore };
