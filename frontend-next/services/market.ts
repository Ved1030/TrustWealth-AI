import api from "./api";

export interface MarketTickerItem {
  symbol: string;
  price: number;
  change: number;
  change_percent: number;
  high: number;
  low: number;
  volume: number;
}

export interface LiveStockData {
  symbol: string;
  price: number;
  change: number;
  change_percent: number;
  high: number;
  low: number;
  volume: number;
  timestamp: string;
}

export const getMarketTicker = async (): Promise<MarketTickerItem[]> => {
  try {
    const resp: any = await api.get("/market/ticker");
    const raw: any[] = resp?.data ?? [];
    return raw.map((item: any) => ({
      symbol: item.symbol ?? "",
      price: item.price ?? 0,
      change: item.change ?? 0,
      change_percent: item.change_percent ?? item.change ?? 0,
      high: item.high ?? item.price ?? 0,
      low: item.low ?? item.price ?? 0,
      volume: item.volume ?? 0,
    }));
  } catch {
    return [];
  }
};

export const getMarketIndices = async (): Promise<MarketTickerItem[]> => {
  try {
    const resp: any = await api.get("/market/indices");
    return resp?.data ?? [];
  } catch {
    return [];
  }
};

export const getLiveStock = async (symbol: string): Promise<LiveStockData | null> => {
  try {
    const resp: any = await api.get(`/stock/live/${symbol}`);
    const d = resp?.data;
    if (!d) return null;
    return {
      symbol: d.symbol ?? symbol,
      price: d.price ?? 0,
      change: d.change ?? 0,
      change_percent: d.change_percent ?? 0,
      high: d.high ?? d.price ?? 0,
      low: d.low ?? d.price ?? 0,
      volume: d.volume ?? 0,
      timestamp: d.timestamp ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
};

export const getMarketOverview = async (): Promise<any> => {
  try {
    return await api.get("/market/intelligence/overview");
  } catch { return null; }
};

export const getSectorRotation = async (): Promise<any> => {
  try {
    return await api.get("/market/intelligence/sectors");
  } catch { return null; }
};

export const getInstitutionalFlow = async (): Promise<any> => {
  try {
    return await api.get("/market/intelligence/institutional");
  } catch { return null; }
};

export const getBreakoutData = async (): Promise<any> => {
  try {
    return await api.get("/market/intelligence/breakouts");
  } catch { return null; }
};

export const getRegimeData = async (): Promise<any> => {
  try {
    return await api.get("/market/intelligence/regime");
  } catch { return null; }
};

export const getDerivativesData = async (): Promise<any> => {
  try {
    return await api.get("/market/intelligence/options");
  } catch { return null; }
};

export const getAnomalyData = async (): Promise<any> => {
  try {
    return await api.get("/market/intelligence/anomalies");
  } catch { return null; }
};

export const getVolatilityData = async (): Promise<any> => {
  try {
    return await api.get("/market/intelligence/volatility");
  } catch { return null; }
};

export const getPremarketData = async (): Promise<any> => {
  try {
    return await api.get("/market/intelligence/premarket");
  } catch { return null; }
};

export const getDailyBrief = async (): Promise<any> => {
  try {
    return await api.get("/market/intelligence/brief");
  } catch { return null; }
};

export const getGlobalMarketData = async (): Promise<any> => {
  try {
    return await api.get("/market/intelligence/global");
  } catch { return null; }
};

export const getMarketNews = async (limit?: number): Promise<any> => {
  try {
    return await api.get(`/market/intelligence/news${limit ? `?limit=${limit}` : ""}`);
  } catch { return null; }
};

export const getEconomicCalendar = async (): Promise<any> => {
  try {
    return await api.get("/market/intelligence/calendar");
  } catch { return null; }
};

export const getMarketHeatmap = async (): Promise<any> => {
  try {
    return await api.get("/market/intelligence/heatmap");
  } catch { return null; }
};

export const getMarketBreadth = async (): Promise<any> => {
  try {
    return await api.get("/market/intelligence/breadth");
  } catch { return null; }
};
