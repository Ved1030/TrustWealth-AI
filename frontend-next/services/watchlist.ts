import api from "./api";
import type {
  WatchlistItem,
  WatchlistAIScore,
  PortfolioImpactResult,
  WatchlistAlert,
  WatchlistOpportunity,
  StockComparison,
  WatchlistAlternative,
  WatchlistHealth,
} from "@/types/watchlist";

const USER_ID = "test-user-1";

export async function getWatchlist(): Promise<WatchlistItem[]> {
  const res = await api.get(`/watchlist/${USER_ID}`);
  return res.data ?? [];
}

export async function addToWatchlist(symbol: string, companyName?: string): Promise<void> {
  await api.post("/watchlist/", { user_id: USER_ID, symbol, company_name: companyName ?? "" });
}

export async function removeFromWatchlist(itemId: string): Promise<void> {
  await api.delete(`/watchlist/${itemId}`);
}

export async function getWatchlistIntelligence(): Promise<Record<string, WatchlistAIScore>> {
  const res = await api.get(`/watchlist/${USER_ID}/intelligence`);
  return res.data ?? {};
}

export async function getStockIntelligence(symbol: string): Promise<WatchlistAIScore> {
  const res = await api.get(`/watchlist/${USER_ID}/intelligence/${symbol}`);
  return res.data;
}

export async function simulateImpact(symbol: string, amount: number): Promise<PortfolioImpactResult> {
  const res = await api.post(`/watchlist/${USER_ID}/simulate`, { symbol, amount });
  return res.data;
}

export async function getAlerts(): Promise<WatchlistAlert[]> {
  const res = await api.get(`/watchlist/${USER_ID}/alerts`);
  return res.data ?? [];
}

export async function getOpportunities(): Promise<WatchlistOpportunity[]> {
  const res = await api.get(`/watchlist/${USER_ID}/opportunities`);
  return res.data ?? [];
}

export async function compareStocks(stockA: string, stockB: string): Promise<StockComparison> {
  const res = await api.get(`/watchlist/${USER_ID}/compare?stock_a=${stockA}&stock_b=${stockB}`);
  return res.data;
}

export async function getAlternatives(symbol: string): Promise<WatchlistAlternative[]> {
  const res = await api.get(`/watchlist/${USER_ID}/alternatives/${symbol}`);
  return res.data ?? [];
}

export async function getWatchlistHealth(): Promise<WatchlistHealth> {
  const res = await api.get(`/watchlist/${USER_ID}/health`);
  return res.data;
}
