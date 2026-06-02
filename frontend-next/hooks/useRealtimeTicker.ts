"use client";

import { useRef, useMemo } from "react";
import { getMarketTicker } from "@/services/market";
import { useCachedQuery } from "@/lib/cache";
import type { MarketTickerItem } from "@/services/market";

interface RealtimeTickerResult {
  items: MarketTickerItem[];
  loading: boolean;
  error: string | null;
  lastUpdated: Date | null;
}

const TICKER_CACHE_KEY = "market_ticker_data";
const TICKER_STALE_TIME = 10_000;
const TICKER_CACHE_TIME = 30_000;

export function useRealtimeTicker(pollInterval = 15000): RealtimeTickerResult {
  const lastUpdatedRef = useRef<Date | null>(null);
  const prevItemsRef = useRef<MarketTickerItem[]>([]);

  const { data, loading, error } = useCachedQuery<MarketTickerItem[]>(
    TICKER_CACHE_KEY,
    async () => {
      const result = await getMarketTicker();
      lastUpdatedRef.current = new Date();
      return result || [];
    },
    {
      staleTime: TICKER_STALE_TIME,
      cacheTime: TICKER_CACHE_TIME,
      refetchInterval: pollInterval,
    }
  );

  const currentItems = data || [];

  const items = useMemo(() => {
    if (currentItems.length === 0) return prevItemsRef.current;
    prevItemsRef.current = currentItems;
    return currentItems;
  }, [currentItems]);

  return {
    items,
    loading: loading && items.length === 0,
    error: !loading && items.length === 0 ? (error || "No market data available") : null,
    lastUpdated: lastUpdatedRef.current,
  };
}
