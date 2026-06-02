"use client";

import { useState, useCallback } from "react";
import {
  apiGetPortfolio,
  apiUploadHoldings,
  apiSubmitManualHoldings,
  apiUpdateHolding as apiUpdateHoldingSvc,
  apiDeleteHolding as apiDeleteHoldingSvc,
  apiReanalyze,
} from "@/services/portfolio";
import { parseCSV } from "@/services/localPortfolio";
import type {
  Holding,
  PortfolioAnalysisResult,
  ManualHoldingInput,
} from "@/types/portfolio";

type UploadState = "idle" | "uploading" | "parsing" | "analyzing" | "success" | "error";

interface UsePortfolioUploadResult {
  portfolio: { id: string; user_id: string; total_value: number; total_invested: number } | null;
  holdings: Holding[];
  analysis: PortfolioAnalysisResult | null;
  uploadState: UploadState;
  uploadProgress: number;
  error: string | null;
  uploadFile: (userId: string, file: File) => Promise<void>;
  submitManual: (userId: string, holdings: ManualHoldingInput[]) => Promise<void>;
  loadPortfolio: (userId: string) => Promise<void>;
  removeHolding: (holdingId: string) => Promise<void>;
  editHolding: (holdingId: string, data: { symbol: string; quantity: number; avg_price: number; sector: string; notes: string }) => Promise<void>;
  reset: () => void;
}

function parseJson(val: any): any {
  if (typeof val === "string") { try { return JSON.parse(val); } catch {} }
  return val;
}

function safeNum(val: any): number | null {
  if (val === null || val === undefined) return null;
  const n = Number(val);
  return Number.isFinite(n) ? n : null;
}

function parseAnalysisData(r: any): PortfolioAnalysisResult {
  return {
    risk_score: safeNum(r.risk_score),
    risk_breakdown: parseJson(r.risk_breakdown),
    trust_score: safeNum(r.trust_score),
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
    holdings_analyzed: r.holdings_analyzed || (r.holdings_data ? (Array.isArray(r.holdings_data) ? r.holdings_data.length : 0) : 0),
  };
}

export function usePortfolioUpload(): UsePortfolioUploadResult {
  const [portfolio, setPortfolio] = useState<{ id: string; user_id: string; total_value: number; total_invested: number } | null>(null);
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [analysis, setAnalysis] = useState<PortfolioAnalysisResult | null>(null);
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const uploadFile = useCallback(async (userId: string, file: File) => {
    setUploadState("uploading");
    setError(null);
    setUploadProgress(10);
    try {
      setUploadProgress(40);
      setUploadState("parsing");
      const text = await file.text();
      const result = parseCSV(text);
      if (result.holdings.length === 0) {
        throw new Error("No valid holdings found in file");
      }
      setUploadProgress(60);
      setUploadState("analyzing");
      console.log("[PORTFOLIO UPLOAD] Started");
      const { holdings: newHoldings, analysis: newAnalysis } = await apiUploadHoldings(userId, result.holdings);
      console.log("[PORTFOLIO SAVED]");
      setHoldings(newHoldings);
      if (newAnalysis) setAnalysis(newAnalysis);
      setUploadProgress(100);
      setUploadState("success");
    } catch (err: any) {
      setError(err?.message || "Upload failed");
      setUploadState("error");
    }
  }, []);

  const submitManual = useCallback(async (userId: string, inputs: ManualHoldingInput[]) => {
    setUploadState("uploading");
    setError(null);
    try {
      setUploadState("analyzing");
      console.log("[PORTFOLIO UPLOAD] Started");
      const { holdings: newHoldings, analysis: newAnalysis } = await apiSubmitManualHoldings(userId, inputs);
      console.log("[PORTFOLIO SAVED]");
      setHoldings(newHoldings);
      if (newAnalysis) setAnalysis(newAnalysis);
      setUploadState("success");
    } catch (err: any) {
      setError(err?.message || "Failed to add holdings");
      setUploadState("error");
    }
  }, []);

  const loadPortfolio = useCallback(async (userId: string) => {
    try {
      const data = await apiGetPortfolio(userId);
      setPortfolio(data.portfolio);
      setHoldings(data.holdings);
      if (data.risk_report) {
        setAnalysis(parseAnalysisData(data.risk_report));
      } else {
        setAnalysis(null);
      }
    } catch {
      setPortfolio(null);
      setHoldings([]);
      setAnalysis(null);
    }
  }, []);

  const removeHolding = useCallback(async (holdingId: string) => {
    try {
      await apiDeleteHoldingSvc(holdingId);
      setHoldings((prev) => prev.filter((h) => h.id !== holdingId));
    } catch (err: any) {
      setError(err?.message || "Failed to delete holding");
    }
  }, []);

  const editHolding = useCallback(async (holdingId: string, data: { symbol: string; quantity: number; avg_price: number; sector: string; notes: string }) => {
    try {
      const updated = await apiUpdateHoldingSvc(holdingId, data);
      setHoldings((prev) => prev.map((h) => (h.id === holdingId ? { ...h, ...updated } : h)));
    } catch (err: any) {
      setError(err?.message || "Failed to update holding");
    }
  }, []);

  const reset = useCallback(() => {
    setPortfolio(null);
    setHoldings([]);
    setAnalysis(null);
    setUploadState("idle");
    setUploadProgress(0);
    setError(null);
  }, []);

  return {
    portfolio,
    holdings,
    analysis,
    uploadState,
    uploadProgress,
    error,
    uploadFile,
    submitManual,
    loadPortfolio,
    removeHolding,
    editHolding,
    reset,
  };
}
