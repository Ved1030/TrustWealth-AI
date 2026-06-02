"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAnalytics } from "./useAnalytics";

const DEFAULT_SYMBOL = "RELIANCE";
const TRENDING_SYMBOLS = ["RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "SBIN", "LT", "ITC", "AAPL", "TSLA"];

export interface DashboardState {
  symbol: string;
  inputValue: string;
  showTrending: boolean;
  data: ReturnType<typeof useAnalytics>["data"];
  loading: boolean;
  error: string | null;
}

export function useStockDashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlSymbol = searchParams.get("symbol");
  const [symbol, setSymbol] = useState(urlSymbol || DEFAULT_SYMBOL);
  const [inputValue, setInputValue] = useState("");
  const [showTrending, setShowTrending] = useState(false);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!initializedRef.current) {
      initializedRef.current = true;
      if (urlSymbol && urlSymbol !== DEFAULT_SYMBOL) {
        setSymbol(urlSymbol.toUpperCase());
      }
    }
  }, [urlSymbol]);

  const { data, loading, error, refetch } = useAnalytics(symbol, 15000);

  const handleAnalyze = useCallback(
    (sym: string) => {
      const s = sym.toUpperCase();
      setInputValue("");
      setShowTrending(false);
      setSymbol(s);
      router.replace(`/dashboard?symbol=${s}`, { scroll: false });
    },
    [router]
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (inputValue.trim()) handleAnalyze(inputValue.trim());
    },
    [inputValue, handleAnalyze]
  );

  return {
    symbol,
    inputValue,
    setInputValue,
    showTrending,
    setShowTrending,
    handleAnalyze,
    handleSubmit,
    refetch,
    data,
    loading,
    error,
    TRENDING_SYMBOLS,
  };
}
