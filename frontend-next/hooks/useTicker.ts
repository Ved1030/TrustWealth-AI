import { useState, useEffect } from "react";
import { getTicker } from "@/services/ticker";
import { StockTicker } from "@/types/stock";

export const useTicker = () => {
  const [tickers, setTickers] = useState<StockTicker[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const fetchTickers = async () => {
      try {
        setLoading(true);
        const data = await getTicker();
        if (mounted) {
          setTickers(data);
          setError(null);
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message || "Failed to fetch ticker data");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchTickers();
    // Optional: set up interval to refresh ticker data
    const interval = setInterval(fetchTickers, 30000); // 30s
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, []);

  return { tickers, loading, error };
};
