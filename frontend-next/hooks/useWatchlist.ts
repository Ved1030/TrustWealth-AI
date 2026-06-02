"use client";

import { useState, useEffect, useCallback } from "react";
import type {
  WatchlistItem,
  WatchlistAIScore,
  PortfolioImpactResult,
  WatchlistAlert,
  WatchlistOpportunity,
  WatchlistHealth,
} from "@/types/watchlist";
import * as watchlistService from "@/services/watchlist";

export function useWatchlist() {
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [intelligence, setIntelligence] = useState<Record<string, WatchlistAIScore>>({});
  const [opportunities, setOpportunities] = useState<WatchlistOpportunity[]>([]);
  const [alerts, setAlerts] = useState<WatchlistAlert[]>([]);
  const [health, setHealth] = useState<WatchlistHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [itemsData, intelData, oppData, alertsData, healthData] = await Promise.all([
        watchlistService.getWatchlist(),
        watchlistService.getWatchlistIntelligence().catch(() => ({})),
        watchlistService.getOpportunities().catch(() => []),
        watchlistService.getAlerts().catch(() => []),
        watchlistService.getWatchlistHealth().catch(() => null),
      ]);
      setItems(itemsData);
      setIntelligence(intelData);
      setOpportunities(oppData);
      setAlerts(alertsData);
      setHealth(healthData);
    } catch (e: any) {
      setError(e?.message || "Failed to load watchlist");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const addStock = useCallback(async (symbol: string, companyName?: string) => {
    await watchlistService.addToWatchlist(symbol, companyName);
    await loadAll();
  }, [loadAll]);

  const removeStock = useCallback(async (itemId: string) => {
    await watchlistService.removeFromWatchlist(itemId);
    await loadAll();
  }, [loadAll]);

  const refresh = useCallback(() => { loadAll(); }, [loadAll]);

  const [simulationResult, setSimulationResult] = useState<PortfolioImpactResult | null>(null);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [selectedStockIntel, setSelectedStockIntel] = useState<WatchlistAIScore | null>(null);

  const simulate = useCallback(async (symbol: string, amount: number) => {
    setSimulating(true);
    try {
      const result = await watchlistService.simulateImpact(symbol, amount);
      setSimulationResult(result);
      return result;
    } catch (e: any) {
      setError(e?.message || "Simulation failed");
      return null;
    } finally {
      setSimulating(false);
    }
  }, []);

  const selectStock = useCallback(async (symbol: string) => {
    setSelectedSymbol(symbol);
    try {
      const intel = await watchlistService.getStockIntelligence(symbol);
      setSelectedStockIntel(intel);
    } catch {
      setSelectedStockIntel(null);
    }
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedSymbol(null);
    setSelectedStockIntel(null);
    setSimulationResult(null);
  }, []);

  return {
    items, intelligence, opportunities, alerts, health,
    loading, simulating, error, setError,
    addStock, removeStock, refresh,
    simulate, simulationResult,
    selectedSymbol, selectedStockIntel, selectStock, clearSelection,
    setSimulationResult,
  };
}
