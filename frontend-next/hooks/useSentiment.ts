import { useState, useEffect, useRef, useCallback } from "react";
import api from "@/services/api";

interface SentimentResult {
  success: boolean;
  symbol: string;
  sentiment_score: number;
  sentiment_label: string;
  confidence: number;
  headline_count: number;
  top_headlines: Array<{
    title: string;
    source: string;
    published_at: string;
  }>;
  source: string;
  timestamp: string;
}

interface UseSentimentResult {
  data: SentimentResult | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useSentiment(
  symbol: string,
  pollIntervalMs: number = 30000
): UseSentimentResult {
  const [data, setData] = useState<SentimentResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const symbolRef = useRef(symbol);

  const fetchData = useCallback(async (currentSymbol: string) => {
    if (!currentSymbol) return;
    try {
      setLoading(true);
      setError(null);
      const resp = await api.get(`/sentiment/${currentSymbol}`);
      if (mountedRef.current && symbolRef.current === currentSymbol) {
        if (resp && typeof resp === "object" && "data" in resp) {
          setData(resp.data as SentimentResult);
        } else {
          setData(resp as unknown as SentimentResult);
        }
        setLoading(false);
      }
    } catch (err: any) {
      if (mountedRef.current) {
        const msg = err?.message || "Failed to fetch sentiment";
        setError(msg);
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    symbolRef.current = symbol;
    fetchData(symbol);

    if (pollIntervalMs > 0) {
      const interval = setInterval(
        () => fetchData(symbolRef.current),
        pollIntervalMs
      );
      return () => {
        mountedRef.current = false;
        clearInterval(interval);
      };
    }

    return () => {
      mountedRef.current = false;
    };
  }, [symbol, pollIntervalMs, fetchData]);

  const refetch = useCallback(() => {
    fetchData(symbolRef.current);
  }, [fetchData]);

  return { data, loading, error, refetch };
}
