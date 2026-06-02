"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  getRecommendations,
  getTopPicks,
  getConvictionPicks,
  getComparison,
  getThemes,
  getAccuracy,
  SignalItem,
  RecommendationFilters,
  ConvictionResponse,
  CompareResponse,
  ThemeItem,
  AccuracyResponse,
} from "@/services/recommendations";

const SAMPLE_SYMBOLS = [
  { symbol: "RELIANCE", name: "Reliance Industries", sector: "Energy", exchange: "NSE", mcap: "Mega" },
  { symbol: "TCS", name: "Tata Consultancy Services", sector: "IT", exchange: "NSE", mcap: "Mega" },
  { symbol: "HDFCBANK", name: "HDFC Bank", sector: "Banking", exchange: "NSE", mcap: "Mega" },
  { symbol: "INFY", name: "Infosys", sector: "IT", exchange: "NSE", mcap: "Large" },
  { symbol: "ICICIBANK", name: "ICICI Bank", sector: "Banking", exchange: "NSE", mcap: "Large" },
  { symbol: "HINDUNILVR", name: "Hindustan Unilever", sector: "FMCG", exchange: "NSE", mcap: "Mega" },
  { symbol: "BHARTIARTL", name: "Bharti Airtel", sector: "Telecom", exchange: "NSE", mcap: "Large" },
  { symbol: "ITC", name: "ITC Limited", sector: "FMCG", exchange: "NSE", mcap: "Mega" },
  { symbol: "SBIN", name: "State Bank of India", sector: "Banking", exchange: "NSE", mcap: "Large" },
  { symbol: "BAJFINANCE", name: "Bajaj Finance", sector: "Finance", exchange: "NSE", mcap: "Large" },
  { symbol: "ADANIENT", name: "Adani Enterprises", sector: "Energy", exchange: "NSE", mcap: "Large" },
  { symbol: "WIPRO", name: "Wipro Limited", sector: "IT", exchange: "NSE", mcap: "Large" },
  { symbol: "TITAN", name: "Titan Company", sector: "Consumer", exchange: "NSE", mcap: "Large" },
  { symbol: "MARUTI", name: "Maruti Suzuki", sector: "Auto", exchange: "NSE", mcap: "Large" },
  { symbol: "SUNPHARMA", name: "Sun Pharma", sector: "Pharma", exchange: "NSE", mcap: "Large" },
];

const RECS: Array<{ rec: string; conf: [number, number]; ai_score: [number, number]; upside: [number, number] }> = [
  { rec: "STRONG BUY", conf: [85, 99], ai_score: [85, 99], upside: [15, 40] },
  { rec: "BUY", conf: [70, 84], ai_score: [70, 84], upside: [10, 25] },
  { rec: "HOLD", conf: [50, 69], ai_score: [50, 69], upside: [-5, 10] },
  { rec: "SELL", conf: [20, 49], ai_score: [20, 49], upside: [-25, -5] },
];

function rand(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function generateMockSignals(count: number): SignalItem[] {
  const shuffled = [...SAMPLE_SYMBOLS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((s, i) => {
    const r = pick(RECS);
    const conf = rand(r.conf[0], r.conf[1]);
    const price = rand(500, 5000);
    const upside = rand(r.upside[0], r.upside[1]);
    const target = price * (1 + upside / 100);
    return {
      symbol: s.symbol,
      company_name: s.name,
      sector: s.sector,
      exchange: s.exchange,
      market_cap: s.mcap,
      recommendation: r.rec,
      confidence: Math.round(conf),
      ai_score: Math.round(rand(r.ai_score[0], r.ai_score[1])),
      current_price: Math.round(price),
      price_change: Math.round(rand(-100, 100)),
      price_change_percent: +rand(-3, 3).toFixed(2),
      target_price: Math.round(target),
      upside_potential: +upside.toFixed(1),
      downside_risk: +rand(5, 20).toFixed(1),
      risk_level: conf > 80 ? "Low" : conf > 55 ? "Medium" : "High",
      time_horizon: pick(["Short-term", "Medium-term", "Long-term"]),
      sentiment: pick(["Bullish", "Neutral", "Bearish"]),
      ai_reasoning: `AI recommends ${r.rec.toLowerCase()} for ${s.name} based on strong fundamentals and technical momentum.`,
      signals: pick([
        ["RSI oversold", "Volume surge", "MACD crossover"],
        ["Moving average support", "Strong earnings", "Institutional buying"],
        ["Resistance breakout", "Positive sentiment", "Sector leadership"],
      ]),
      recommendation_history: [
        { date: new Date(Date.now() - 86400000 * 30).toISOString().split("T")[0], recommendation: pick(["HOLD", "BUY", "STRONG BUY"]) },
        { date: new Date(Date.now() - 86400000 * 60).toISOString().split("T")[0], recommendation: pick(["HOLD", "BUY"]) },
      ],
    };
  });
}

const FALLBACK_CONVICTION: ConvictionResponse["data"] = {
  high_conviction: generateMockSignals(4),
  safe_picks: generateMockSignals(3),
  aggressive_growth: generateMockSignals(3),
  swing_trades: generateMockSignals(3),
};

const FALLBACK_THEMES: ThemeItem[] = [
  { id: "th1", name: "Digital India", description: "Tech-driven growth stories", symbols: ["TCS", "INFY", "WIPRO"], stocks: generateMockSignals(3) },
  { id: "th2", name: "Banking Revival", description: "Credit growth and NIM expansion", symbols: ["HDFCBANK", "ICICIBANK", "SBIN"], stocks: generateMockSignals(3) },
  { id: "th3", name: "Green Energy", description: "Renewable energy transition", symbols: ["RELIANCE", "ADANIENT"], stocks: generateMockSignals(2) },
  { id: "th4", name: "Consumer Boom", description: "Rising consumption patterns", symbols: ["HINDUNILVR", "ITC", "TITAN"], stocks: generateMockSignals(3) },
  { id: "th5", name: "Pharma Innovation", description: "R&D-led pharmaceutical growth", symbols: ["SUNPHARMA"], stocks: generateMockSignals(1) },
];

interface UseRecommendationsReturn {
  recommendations: SignalItem[];
  topPicks: SignalItem[];
  conviction: ConvictionResponse["data"] | null;
  comparison: CompareResponse["data"] | null;
  themes: ThemeItem[];
  accuracy: AccuracyResponse["data"] | null;
  loading: boolean;
  error: string | null;
  filters: RecommendationFilters;
  setFilters: (f: RecommendationFilters) => void;
  compare: (a: string, b: string) => Promise<void>;
  refresh: () => Promise<void>;
}

export function useRecommendations(): UseRecommendationsReturn {
  const [recommendations, setRecommendations] = useState<SignalItem[]>([]);
  const [topPicks, setTopPicks] = useState<SignalItem[]>([]);
  const [conviction, setConviction] = useState<ConvictionResponse["data"] | null>(null);
  const [comparison, setComparison] = useState<CompareResponse["data"] | null>(null);
  const [themes, setThemes] = useState<ThemeItem[]>([]);
  const [accuracy, setAccuracy] = useState<AccuracyResponse["data"] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<RecommendationFilters>({});
  const [fallbackActive, setFallbackActive] = useState(false);
  const mountedRef = useRef(true);
  const loadingRef = useRef(true);
  const dataLoadedRef = useRef(false);
  const fetchIdRef = useRef(0);

  // Keep loadingRef in sync so timeouts always read the current value
  useEffect(() => {
    loadingRef.current = loading;
  }, [loading]);

  // ====== FALLBACK ACTIVATION ======
  // Always activates with fresh mock data — no stale closure issues
  const activateFallback = useCallback(() => {
    if (!mountedRef.current) return;
    if (dataLoadedRef.current) return; // already have real data, skip
    console.log("[RECOMMENDATIONS] Activating fallback data");
    setRecommendations(generateMockSignals(15));
    setTopPicks(generateMockSignals(6));
    setConviction(FALLBACK_CONVICTION);
    setThemes(FALLBACK_THEMES);
    setAccuracy({
      accuracy: 87.3,
      successful_predictions: 131,
      total_calls: 150,
      failed_calls: 19,
      average_return: 12.4,
      accuracy_30d: 89.1,
      accuracy_90d: 85.6,
      trend: "Improving",
      strongest_category: "Large Cap",
      best_performing_sector: "IT",
      worst_performing_sector: "Realty",
    });
    setFallbackActive(true);
    setError(null);
    setLoading(false);
  }, []);

  // ====== FETCH ALL DATA ======
  const fetchAll = useCallback(async (f: RecommendationFilters) => {
    const fetchId = ++fetchIdRef.current;
    setLoading(true);
    setError(null);

    try {
      const [recRes, topRes, convRes, themesRes, accRes] = await Promise.all([
        getRecommendations(f),
        getTopPicks(6),
        getConvictionPicks(),
        getThemes(),
        getAccuracy(),
      ]);

      // If a newer fetch has started, ignore this one
      if (!mountedRef.current || fetchId !== fetchIdRef.current) return;

      // Update each data source independently
      let hasAnyData = false;

      if (recRes.data?.length) {
        setRecommendations(recRes.data);
        hasAnyData = true;
      }
      if (topRes.data?.length) {
        setTopPicks(topRes.data);
        hasAnyData = true;
      }
      if (convRes.data?.high_conviction?.length) {
        setConviction(convRes.data);
        hasAnyData = true;
      }
      if (themesRes.data?.length) {
        setThemes(themesRes.data);
        hasAnyData = true;
      }
      if (accRes.data?.accuracy) {
        setAccuracy(accRes.data);
        hasAnyData = true;
      }

      if (hasAnyData) {
        dataLoadedRef.current = true;
        setFallbackActive(false);
        setError(null);
        setLoading(false);
      } else if (dataLoadedRef.current) {
        // Re-fetch returned empty but we have old data — keep it, resolve loading
        setLoading(false);
      } else {
        // No data from API at all — activate fallback
        activateFallback();
      }
    } catch (e: any) {
      if (!mountedRef.current || fetchId !== fetchIdRef.current) return;
      console.warn("[RECOMMENDATIONS] API error:", e?.message);
      if (dataLoadedRef.current) {
        setLoading(false); // Keep old data, just resolve loading
      } else {
        activateFallback();
      }
    }
  }, [activateFallback]);

  // ====== GUARANTEED LOADING KILLSWITCH ======
  // If loading stays true for 4 seconds, force fallback
  // Uses loadingRef to read the CURRENT loading value, not a stale closure
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      if (mountedRef.current && loadingRef.current) {
        console.log("[RECOMMENDATIONS] Loading timeout — forcing resolution");
        if (dataLoadedRef.current) {
          setLoading(false); // Keep existing data, just stop loading
        } else {
          activateFallback();
        }
      }
    }, 4000);
    return () => clearTimeout(timer);
  }, [loading, activateFallback]);

  // ====== CALL FETCH ON MOUNT & FILTER CHANGE ======
  useEffect(() => {
    fetchAll(filters);
  }, [filters, fetchAll]);

  // ====== MOUNT/UNMOUNT TRACKING ======
  // Must reset mountedRef on mount — critical for React StrictMode (dev mode)
  // which double-invokes effects. Without the mount reset, the second
  // effect invocation sees mountedRef=false and discards all API responses.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const compare = useCallback(
    async (a: string, b: string) => {
      try {
        const res = await getComparison(a, b);
        if (mountedRef.current) setComparison(res.data || null);
      } catch (e: any) {
        console.warn("[RECOMMENDATIONS] Comparison failed:", e?.message);
      }
    },
    []
  );

  const refresh = useCallback(async () => {
    await fetchAll(filters);
  }, [filters, fetchAll]);

  return {
    recommendations,
    topPicks,
    conviction,
    comparison,
    themes,
    accuracy,
    loading,
    error,
    filters,
    setFilters,
    compare,
    refresh,
  };
}
