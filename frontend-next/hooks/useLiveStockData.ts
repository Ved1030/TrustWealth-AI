"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { getStockHistory } from "@/services/stock";
import { getTicker } from "@/services/ticker";
import { getLiveStock } from "@/services/market";
import type { StockHistory, ChartRange, RealtimePrice } from "@/types/stock";

const RANGE_DAYS: Record<ChartRange, number> = {
  "1D": 1, "1W": 7, "1M": 30, "3M": 90, "1Y": 365, "ALL": 9999,
};

const RANGE_PARAM: Record<ChartRange, string> = {
  "1D": "1D", "1W": "5D", "1M": "1M", "3M": "3M", "1Y": "1Y", "ALL": "MAX",
};

interface LiveStockDataResult {
  data: StockHistory[];
  filtered: StockHistory[];
  realtime: RealtimePrice | null;
  loading: boolean;
  error: string | null;
  range: ChartRange;
  setRange: (r: ChartRange) => void;
  isUp: boolean;
  changePercent: string;
  currentPrice: number;
  refetch: () => void;
}

export function useLiveStockData(symbol: string, pollInterval = 5000): LiveStockDataResult {
  const [data, setData] = useState<StockHistory[]>([]);
  const [tickerPrice, setTickerPrice] = useState<number | null>(null);
  const [tickerChange, setTickerChange] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<ChartRange>("1M");
  const mountedRef = useRef(true);
  const symbolRef = useRef(symbol);

  const fetchData = useCallback(async (currentSymbol: string) => {
    if (!currentSymbol) return;
    try {
      const history = await getStockHistory(currentSymbol, RANGE_PARAM[range]);
      if (mountedRef.current && symbolRef.current === currentSymbol) {
        setData(history);
        setError(null);
      }
    } catch (err: any) {
      if (mountedRef.current && symbolRef.current === currentSymbol) {
        setError(err?.message || "Failed to fetch stock data");
      }
    } finally {
      if (mountedRef.current && symbolRef.current === currentSymbol) {
        setLoading(false);
      }
    }
  }, [range]);

  const fetchTicker = useCallback(async () => {
    try {
      const tickers = await getTicker();
      if (mountedRef.current && Array.isArray(tickers)) {
        const match = tickers.find(
          (t: any) => t.symbol?.toUpperCase() === symbolRef.current?.toUpperCase()
        );
        if (match) {
          setTickerPrice(match.price);
          setTickerChange(match.change || 0);
          return;
        }
      }
    } catch {}
    try {
      const live = await getLiveStock(symbolRef.current);
      if (mountedRef.current && live) {
        setTickerPrice(live.price);
        setTickerChange(live.change_percent);
      }
    } catch {}
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    symbolRef.current = symbol;
    setLoading(true);
    fetchData(symbol);
    fetchTicker();

    const historyInterval = setInterval(() => fetchData(symbol), pollInterval);
    const tickerInterval = setInterval(() => fetchTicker(), 3000);

    return () => {
      mountedRef.current = false;
      clearInterval(historyInterval);
      clearInterval(tickerInterval);
    };
  }, [symbol, pollInterval, fetchData, fetchTicker]);

  const days = RANGE_DAYS[range];
  const filtered = data.length > 0 ? data.slice(-days) : [];

  const startPrice = filtered[0]?.price ?? 0;
  const endPrice = filtered[filtered.length - 1]?.price ?? 0;
  const latestHistoryPrice = filtered[filtered.length - 1]?.price ?? 0;
  const currentPrice = tickerPrice ?? latestHistoryPrice;
  const effectiveChange = tickerPrice !== null ? tickerChange : (startPrice ? ((endPrice - startPrice) / startPrice) * 100 : 0);
  const isUp = effectiveChange >= 0;
  const changePercent = startPrice
    ? ((currentPrice - startPrice) / startPrice * 100).toFixed(2)
    : "0.00";

  const high = Math.max(...filtered.map((d) => d.price), currentPrice);
  const low = Math.min(...filtered.map((d) => d.price), currentPrice);

  const realtime: RealtimePrice | null = data.length > 0 ? {
    price: currentPrice,
    change: currentPrice - startPrice,
    changePercent: parseFloat(changePercent),
    high, low, volume: 0,
    timestamp: new Date().toISOString(),
  } : null;

  const refetch = useCallback(() => {
    fetchData(symbolRef.current);
    fetchTicker();
  }, [fetchData, fetchTicker]);

  return {
    data, filtered, realtime, loading, error, range, setRange,
    isUp, changePercent, currentPrice, refetch,
  };
}
