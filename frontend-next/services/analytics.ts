import api from "./api";

export interface AnalyticsResponse {
  success: boolean;
  data: {
    symbol: string;
    trust_score: number;
    risk_score: number;
    crash_probability: number;
    health_score: number;
    market_regime: string;
    ai_confidence: number;
    recommendation: string;
    sentiment: {
      news: number;
      social: number;
      analyst: number;
      technical: number;
      overall: number;
    };
    price: {
      current: number | null;
      change: number | null;
      change_percent: number | null;
    } | null;
  };
}

export const getAnalytics = async (
  symbol: string
): Promise<AnalyticsResponse> => {
  return await api.get(`/analytics/${symbol}`);
};
