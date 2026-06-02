import { useRef } from "react";
import { getAnalytics, AnalyticsResponse } from "@/services/analytics";
import { useCachedQuery } from "@/lib/cache";

export interface UseAnalyticsResult {
  data: AnalyticsResponse["data"] | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useAnalytics(
  symbol: string,
  pollIntervalMs: number = 15000
): UseAnalyticsResult {
  const key = symbol ? `analytics:${symbol}` : "analytics:empty";

  const { data, loading, error, refetch } = useCachedQuery<AnalyticsResponse["data"] | null>(
    key,
    async () => {
      if (!symbol) return null;
      const resp = await getAnalytics(symbol);
      const payload =
        resp && typeof resp === "object" && "data" in resp
          ? (resp as any).data
          : resp;
      return payload as AnalyticsResponse["data"];
    },
    {
      staleTime: Math.min(pollIntervalMs - 1000, 10_000),
      cacheTime: pollIntervalMs + 5_000,
      enabled: !!symbol,
      refetchInterval: pollIntervalMs,
    }
  );

  return {
    data: data ?? null,
    loading: loading && !!symbol,
    error,
    refetch,
  };
}
