"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import type { Holding, PortfolioAnalysisResult, ManualHoldingInput } from "@/types/portfolio";
import {
  parseCSV,
  type CSVParseResult,
} from "@/services/localPortfolio";
import {
  apiGetPortfolio,
  apiUploadHoldings,
  apiSubmitManualHoldings,
  apiAddHolding,
  apiUpdateHolding,
  apiDeleteHolding,
  apiResetPortfolio,
  apiReanalyze,
} from "@/services/portfolio";

export type UploadState = "idle" | "uploading" | "parsing" | "analyzing" | "success" | "error";

export function usePortfolio() {
  const { user } = useAuth();
  const userId = String(user?.id || "");

  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [analysis, setAnalysis] = useState<PortfolioAnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const loadedRef = useRef(false);
  const portfolioIdRef = useRef<string | null>(null);

  const refresh = useCallback(async () => {
    if (!userId) return;
    console.log("[PORTFOLIO] === PORTFOLIO LOADED ===");
    try {
      const data = await apiGetPortfolio(userId);
      portfolioIdRef.current = data.portfolio?.id || null;

      if (data.holdings && data.holdings.length > 0) {
        setHoldings(data.holdings);
        console.log("[PORTFOLIO] === HOLDINGS LOADED === count:", data.holdings.length);
      } else {
        setHoldings([]);
        setAnalysis(null);
        console.log("[PORTFOLIO] === HOLDINGS LOADED === none");
        return;
      }

      console.log("[PORTFOLIO] === MARKET DATA LOADING ===");
      try {
        const freshAnalysis = await apiReanalyze(userId);
        console.log("[PORTFOLIO] === ANALYSIS GENERATED ===");
        console.log("[PORTFOLIO] === RISK CALCULATED === score:", freshAnalysis?.risk_score);
        console.log("[PORTFOLIO] === TRUST CALCULATED === score:", freshAnalysis?.trust_score);
        console.log("[PORTFOLIO] === TOP HOLDING GENERATED ===", freshAnalysis?.top_holding);
        console.log("[PORTFOLIO] === SECTOR ALLOCATION GENERATED === sectors:", Object.keys(freshAnalysis?.sector_exposure || {}).length);
        setAnalysis(freshAnalysis);
        setError(null);
        return;
      } catch (analyzeErr) {
        console.warn("[PORTFOLIO] === MARKET DATA UNAVAILABLE === reanalysis failed, using stored:",
          (analyzeErr as any)?.message || analyzeErr);
      }

      if (data.risk_report) {
        const r = data.risk_report;
        const parseJson = (val: any): any => {
          if (typeof val === "string") { try { return JSON.parse(val); } catch {} }
          return val;
        };

        const safeNum = (val: any): number | null => {
          if (val === null || val === undefined) return null;
          const n = Number(val);
          return Number.isFinite(n) ? n : null;
        };

        const trustReport = data.trust_report || {};
        setAnalysis({
          risk_score: safeNum(r.risk_score),
          risk_breakdown: parseJson(r.risk_breakdown),
          trust_score: safeNum(trustReport.trust_score) ?? safeNum(r.trust_score),
          trust_breakdown: parseJson(r.trust_breakdown),
          health_score: safeNum(r.health_score),
          crash_probability: safeNum(r.crash_risk) ?? safeNum(r.crash_probability),
          crash_risk: safeNum(r.crash_risk) ?? safeNum(r.crash_probability),
          diversification_score: safeNum(r.diversification_score),
          total_value: safeNum(r.total_value) ?? 0,
          total_invested: safeNum(r.total_invested) ?? 0,
          total_pnl: safeNum(r.total_pnl) ?? 0,
          top_holding: r.top_holding || "",
          sector_exposure: parseJson(r.sector_exposure) || {},
          sector_allocation: parseJson(r.sector_allocation) || parseJson(r.sector_exposure) || {},
          market_cap_allocation: parseJson(r.market_cap_allocation) || {},
          portfolio_beta: safeNum(r.portfolio_beta),
          portfolio_volatility: safeNum(r.portfolio_volatility),
          sharpe_ratio: safeNum(r.sharpe_ratio),
          expected_return: safeNum(r.expected_return),
          holdings_data: parseJson(r.holdings_data) || [],
          strengths: parseJson(r.strengths) || [],
          weaknesses: parseJson(r.weaknesses) || [],
          recommendations: parseJson(r.recommendations) || [],
          top_risks: parseJson(r.top_risks) || [],
          top_strengths: parseJson(r.top_strengths) || [],
          ai_confidence: safeNum(r.ai_confidence) ?? 0,
          status: r.status || "completed",
          holdings_analyzed: r.holdings_analyzed || data.holdings.length,
        });
      } else {
        setAnalysis(null);
      }

      setError(null);
    } catch (e: any) {
      console.error("[PORTFOLIO] error:", e);
      setError(e?.message || "Failed to load portfolio");
    }
  }, [userId]);

  useEffect(() => {
    if (!userId || loadedRef.current) return;
    loadedRef.current = true;
    (async () => {
      console.log("[PORTFOLIO LOAD] initial page load");
      await refresh();
      setLoading(false);
    })();
  }, [userId, refresh]);

  const [parseResult, setParseResult] = useState<CSVParseResult | null>(null);

  const uploadFile = useCallback(
    async (file: File) => {
      setError(null);
      setParseResult(null);
      setUploadState("uploading");
      setUploadProgress(10);

      try {
        setUploadState("parsing");
        setUploadProgress(40);

        const text = await file.text();
        const result = parseCSV(text);

        if (result.holdings.length === 0) {
          const detail = result.errors.length > 0
            ? result.errors.slice(0, 5).join("; ")
            : "Could not detect required columns.";
          throw new Error(`No valid holdings found. ${detail}`);
        }

        setUploadProgress(60);
        setUploadState("analyzing");

        console.log("[PORTFOLIO UPLOAD] Started");
        const { holdings: newHoldings, analysis: newAnalysis } = await apiUploadHoldings(userId, result.holdings);
        console.log("[PORTFOLIO SAVED]");
        setHoldings(newHoldings);
        if (newAnalysis) setAnalysis(newAnalysis);

        setParseResult(result);
        setUploadProgress(100);
        setUploadState("success");

        if (result.errors.length > 0) {
          const topErrors = result.errors.slice(0, 3).join("; ");
          const suffix = result.errors.length > 3 ? ` (+${result.errors.length - 3} more)"` : "";
          setError(`${result.parsedCount} holdings imported. ${result.skippedCount} row${result.skippedCount > 1 ? "s" : ""} skipped: ${topErrors}${suffix}`);
        }

        setTimeout(() => setUploadState("idle"), 3000);
      } catch (e: any) {
        setError(e.message || "Failed to process file");
        setUploadState("error");
      }
    },
    [userId, refresh]
  );

  const submitManual = useCallback(
    async (inputs: ManualHoldingInput[]) => {
      setError(null);
      setUploadState("uploading");

      console.log("[PORTFOLIO UPLOAD] Started");
      const { holdings: newHoldings, analysis: newAnalysis } = await apiSubmitManualHoldings(userId, inputs);
      console.log("[PORTFOLIO SAVED]");
      setHoldings(newHoldings);
      if (newAnalysis) setAnalysis(newAnalysis);

      setUploadState("idle");
    },
    [userId]
  );

  const removeHolding = useCallback(
    async (holdingId: string) => {
      try {
        console.log("[PORTFOLIO SAVE] deleting holding:", holdingId);
        await apiDeleteHolding(holdingId);
        await refresh();
      } catch (e: any) {
        setError(e?.message || "Failed to delete holding");
      }
    },
    [userId, refresh]
  );

  const editHolding = useCallback(
    async (
      holdingId: string,
      data: { symbol: string; quantity: number; avg_price: number; sector: string; notes: string }
    ) => {
      try {
        console.log("[PORTFOLIO SAVE] updating holding:", holdingId);
        await apiUpdateHolding(holdingId, data);
        await refresh();
      } catch (e: any) {
        setError(e?.message || "Failed to update holding");
      }
    },
    [userId, refresh]
  );

  const reset = useCallback(async () => {
    console.log("[PORTFOLIO SAVE] resetting portfolio");
    await apiResetPortfolio(userId);
    setHoldings([]);
    setAnalysis(null);
    setError(null);
    setUploadState("idle");
  }, [userId]);

  const hasHoldings = holdings.length > 0;

  return {
    holdings,
    analysis,
    loading,
    uploadState,
    uploadProgress,
    error,
    hasHoldings,
    uploadFile,
    submitManual,
    removeHolding,
    editHolding,
    reset,
    setUploadState,
    parseResult,
  };
}
