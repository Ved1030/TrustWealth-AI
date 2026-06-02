import { useMemo } from "react";
import { getRisk } from "../services/risk";
import { getTrustScore } from "../services/trust";
import { getCrashProbability } from "../services/crash";
import { getRecommendation } from "../services/recommendation";
import { getSentiment } from "../services/sentiment";
import { useCachedQuery } from "@/lib/cache";

interface StockAnalysisData {
  risk: any;
  trust: any;
  crash: any;
  recommendation: any;
  sentiment: any;
}

interface UseStockAnalysisResult {
  data: StockAnalysisData;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

function unwrapResponse(resp: any): any {
  if (resp && typeof resp === "object" && "data" in resp) {
    return resp.data;
  }
  return resp;
}

const emptyData: StockAnalysisData = {
  risk: null, trust: null, crash: null, recommendation: null, sentiment: null,
};

async function fetchStockAnalysis(symbol: string): Promise<StockAnalysisData> {
  if (!symbol) return emptyData;
  const [riskResp, trustResp, crashResp, recResp, sentResp] = await Promise.all([
    getRisk(symbol).catch(() => null),
    getTrustScore(symbol).catch(() => null),
    getCrashProbability(symbol).catch(() => null),
    getRecommendation(symbol).catch(() => null),
    getSentiment(symbol).catch(() => null),
  ]);

  return {
    risk: unwrapResponse(riskResp),
    trust: unwrapResponse(trustResp),
    crash: unwrapResponse(crashResp),
    recommendation: unwrapResponse(recResp),
    sentiment: unwrapResponse(sentResp),
  };
}

export const useStockAnalysis = (symbol: string, pollIntervalMs = 0): UseStockAnalysisResult => {
  const key = symbol ? `stock_analysis:${symbol}` : "stock_analysis:empty";

  const { data, loading, error, refetch } = useCachedQuery<StockAnalysisData>(
    key,
    () => fetchStockAnalysis(symbol),
    {
      staleTime: pollIntervalMs > 0 ? Math.min(pollIntervalMs - 1000, 15_000) : 15_000,
      cacheTime: pollIntervalMs > 0 ? pollIntervalMs + 10_000 : 30_000,
      enabled: !!symbol,
      refetchInterval: pollIntervalMs > 0 ? pollIntervalMs : undefined,
    }
  );

  return {
    data: data || emptyData,
    loading: loading && !!symbol,
    error,
    refetch,
  };
};
