import api from "./api";

export interface SignalItem {
  symbol: string;
  company_name: string;
  sector: string;
  exchange: string;
  market_cap: string;
  recommendation: string;
  confidence: number;
  ai_score: number;
  current_price: number;
  price_change: number;
  price_change_percent: number;
  target_price: number;
  upside_potential: number;
  downside_risk: number;
  risk_level: string;
  time_horizon: string;
  sentiment: string;
  ai_reasoning: string;
  signals: string[];
  recommendation_history: { date: string; recommendation: string }[];
}

export interface RecommendationListResponse {
  success: boolean;
  count: number;
  data: SignalItem[];
}

export interface ConvictionResponse {
  success: boolean;
  data: {
    high_conviction: SignalItem[];
    safe_picks: SignalItem[];
    aggressive_growth: SignalItem[];
    swing_trades: SignalItem[];
  };
}

export interface CompareResponse {
  success: boolean;
  data: {
    success: boolean;
    symbol_a: SignalItem;
    symbol_b: SignalItem;
  };
}

export interface ThemeItem {
  id: string;
  name: string;
  description: string;
  symbols: string[];
  stocks: SignalItem[];
}

export interface ThemesResponse {
  success: boolean;
  count: number;
  data: ThemeItem[];
}

export interface AccuracyResponse {
  success: boolean;
  data: {
    accuracy: number;
    successful_predictions: number;
    total_calls: number;
    failed_calls: number;
    average_return: number;
    accuracy_30d: number;
    accuracy_90d: number;
    trend: string;
    strongest_category: string;
    best_performing_sector: string;
    worst_performing_sector: string;
  };
}

export interface RecommendationFilters {
  recommendation?: string;
  sector?: string;
  risk_level?: string;
  exchange?: string;
  sort_by?: string;
  sort_order?: string;
}

export const getRecommendations = async (
  filters?: RecommendationFilters
): Promise<RecommendationListResponse> => {
  try {
    const params: Record<string, string> = {};
    if (filters) {
      if (filters.recommendation) params.recommendation = filters.recommendation;
      if (filters.sector) params.sector = filters.sector;
      if (filters.risk_level) params.risk_level = filters.risk_level;
      if (filters.exchange) params.exchange = filters.exchange;
      if (filters.sort_by) params.sort_by = filters.sort_by;
      if (filters.sort_order) params.sort_order = filters.sort_order;
    }
    const resp: any = await api.get("/recommendations", { params });
    return resp;
  } catch {
    return { success: false, count: 0, data: [] };
  }
};

export const getTopPicks = async (
  limit: number = 6
): Promise<RecommendationListResponse> => {
  try {
    const resp: any = await api.get("/recommendations/top", {
      params: { limit },
    });
    return resp;
  } catch {
    return { success: false, count: 0, data: [] };
  }
};

export const getConvictionPicks = async (): Promise<ConvictionResponse> => {
  try {
    const resp: any = await api.get("/recommendations/conviction");
    return resp;
  } catch {
    return { success: false, data: { high_conviction: [], safe_picks: [], aggressive_growth: [], swing_trades: [] } };
  }
};

export const getComparison = async (
  symbolA: string,
  symbolB: string
): Promise<CompareResponse> => {
  try {
    const resp: any = await api.get("/recommendations/compare", {
      params: { symbol_a: symbolA, symbol_b: symbolB },
    });
    return resp;
  } catch {
    return { success: false, data: { success: false, symbol_a: {} as SignalItem, symbol_b: {} as SignalItem } };
  }
};

export const getThemes = async (): Promise<ThemesResponse> => {
  try {
    const resp: any = await api.get("/recommendations/themes");
    return resp;
  } catch {
    return { success: false, count: 0, data: [] };
  }
};

export const getAccuracy = async (): Promise<AccuracyResponse> => {
  try {
    const resp: any = await api.get("/recommendations/accuracy");
    return resp;
  } catch {
    return { success: false, data: { accuracy: 0, successful_predictions: 0, total_calls: 0, failed_calls: 0, average_return: 0, accuracy_30d: 0, accuracy_90d: 0, trend: "N/A", strongest_category: "N/A", best_performing_sector: "N/A", worst_performing_sector: "N/A" } };
  }
};
