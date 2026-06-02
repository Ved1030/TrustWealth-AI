import api from "./api";
import type { Holding, ManualHoldingInput, PortfolioAnalysisResult } from "@/types/portfolio";

interface SubmissionResult {
  holdings: Holding[];
  analysis: PortfolioAnalysisResult | null;
}

export async function apiGetPortfolio(userId: string): Promise<{ portfolio: any; holdings: Holding[]; risk_report?: any; trust_report?: any }> {
  console.log("[PORTFOLIO LOAD] GET /portfolio/user/", userId);
  if (!userId) throw new Error("Not authenticated");
  const resp: any = await api.get(`/portfolio/user/${userId}`);
  console.log("[PORTFOLIO LOAD] response:", JSON.stringify(resp).slice(0, 300));
  return resp?.data || { portfolio: null, holdings: [] };
}

export async function apiUploadHoldings(userId: string, holdings: ManualHoldingInput[]): Promise<SubmissionResult> {
  console.log("[PORTFOLIO SAVE] POST /portfolio/holdings for user=", userId, "count=", holdings.length);
  if (!userId) throw new Error("Not authenticated");
  const resp: any = await api.post("/portfolio/holdings", { user_id: userId, holdings });
  console.log("[SUPABASE INSERT] holdings inserted:", resp?.data?.portfolio?.count || 0);
  console.log("[PORTFOLIO SAVED]");
  const holdingsResult = resp?.data?.portfolio?.holdings || resp?.data?.holdings || [];
  const analysisResult = resp?.data?.analysis || null;
  return { holdings: holdingsResult, analysis: analysisResult };
}

export async function apiSubmitManualHoldings(userId: string, holdings: ManualHoldingInput[]): Promise<SubmissionResult> {
  console.log("[PORTFOLIO SAVE] POST /portfolio/manual for user=", userId, "count=", holdings.length);
  if (!userId) throw new Error("Not authenticated");
  const resp: any = await api.post("/portfolio/manual", { user_id: userId, holdings });
  console.log("[SUPABASE INSERT] manual holdings inserted:", resp?.data?.portfolio?.count || 0);
  console.log("[PORTFOLIO SAVED]");
  const holdingsResult = resp?.data?.portfolio?.holdings || resp?.data?.holdings || [];
  const analysisResult = resp?.data?.analysis || null;
  return { holdings: holdingsResult, analysis: analysisResult };
}

export async function apiAddHolding(userId: string, portfolioId: string, holding: ManualHoldingInput): Promise<Holding> {
  console.log("[PORTFOLIO SAVE] POST /holdings/", portfolioId);
  if (!userId) throw new Error("Not authenticated");
  const resp: any = await api.post(`/holdings/${portfolioId}`, { ...holding, user_id: userId });
  console.log("[SUPABASE INSERT] single holding:", resp?.data?.id);
  return resp?.data;
}

export async function apiUpdateHolding(holdingId: string, data: Partial<Holding>): Promise<Holding> {
  console.log("[PORTFOLIO SAVE] PUT /holdings/", holdingId);
  const resp: any = await api.put(`/holdings/${holdingId}`, data);
  console.log("[SUPABASE UPDATE] holding:", holdingId);
  return resp?.data;
}

export async function apiDeleteHolding(holdingId: string): Promise<void> {
  console.log("[PORTFOLIO SAVE] DELETE /holdings/", holdingId);
  await api.delete(`/holdings/${holdingId}`);
  console.log("[SUPABASE DELETE] holding:", holdingId);
}

export async function apiResetPortfolio(userId: string): Promise<void> {
  console.log("[PORTFOLIO SAVE] DELETE /portfolio/", userId);
  if (!userId) throw new Error("Not authenticated");
  await api.delete(`/portfolio/${userId}`);
  console.log("[SUPABASE DELETE] portfolio reset for user:", userId);
}

export async function apiReanalyze(userId: string): Promise<PortfolioAnalysisResult> {
  console.log("[PORTFOLIO ANALYZE] POST /portfolio/analyze/", userId);
  if (!userId) throw new Error("Not authenticated");
  const resp: any = await api.post(`/portfolio/analyze/${userId}`);
  console.log("[PORTFOLIO ANALYZE] response received");
  return resp?.data || null;
}

export interface PortfolioStockData {
  symbol: string;
  company_name: string;
  sector: string | null;
  industry: string | null;
  price: number | null;
  change: number;
  change_percent: number;
  fundamentals: {
    market_cap: number | null;
    pe_ratio: number | null;
    eps: number | null;
    roe: number | null;
    debt_to_equity: number | null;
    revenue: number | null;
    revenue_growth: number | null;
    profit_margins: number | null;
    operating_margins: number | null;
    dividend_yield: number | null;
    beta: number | null;
    fifty_two_high: number | null;
    fifty_two_low: number | null;
    sector: string | null;
    industry: string | null;
    long_business_summary: string | null;
    company_name: string;
    book_value: number | null;
    price_to_book: number | null;
    earnings_growth: number | null;
    held_percent_institutions: number | null;
    held_percent_insiders: number | null;
  };
  user_position: {
    has_position: boolean;
    quantity: number;
    avg_price: number;
    current_price: number;
    investment: number;
    current_value: number;
    pnl: number;
    pnl_percent: number;
    weight: number;
    sector_exposure: number;
    purchase_date: string | null;
    notes: string;
  };
}

export async function apiGetPortfolioStock(symbol: string, userId: string): Promise<PortfolioStockData> {
  console.log("[PORTFOLIO STOCK] GET /portfolio/stock/", symbol, "user=", userId);
  if (!userId) throw new Error("Not authenticated");
  const resp: any = await api.get(`/portfolio/stock/${symbol}?user_id=${userId}`);
  console.log("[PORTFOLIO STOCK] response received");
  return resp?.data || null;
}
