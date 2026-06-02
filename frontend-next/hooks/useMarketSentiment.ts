import { useState, useEffect, useRef, useCallback } from "react";
import api from "@/services/api";

interface MarketSentimentResult {
  success: boolean;
  market_sentiment: number;
  market_label: string;
  symbols_analyzed: number;
  data: Array<{
    success: boolean;
    symbol: string;
    sentiment_score: number;
    sentiment_label: string;
    confidence: number;
  }>;
}

interface UseMarketSentimentResult {
  data: MarketSentimentResult | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useMarketSentiment(
  pollIntervalMs: number = 60000
): UseMarketSentimentResult {
  const [data, setData] = useState<MarketSentimentResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const resp = await api.get("/sentiment/trending");
      if (mountedRef.current) {
        if (resp && typeof resp === "object" && "data" in resp) {
          setData(resp.data as MarketSentimentResult);
        } else {
          setData(resp as unknown as MarketSentimentResult);
        }
        setLoading(false);
      }
    } catch (err: any) {
      if (mountedRef.current) {
        setError(err?.message || "Failed to fetch market sentiment");
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    fetchData();

    if (pollIntervalMs > 0) {
      const interval = setInterval(fetchData, pollIntervalMs);
      return () => {
        mountedRef.current = false;
        clearInterval(interval);
      };
    }

    return () => {
      mountedRef.current = false;
    };
  }, [pollIntervalMs, fetchData]);

  const refetch = useCallback(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch };
}
