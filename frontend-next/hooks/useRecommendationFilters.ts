"use client";

import { useState, useCallback } from "react";

export interface FilterState {
  recommendation: string;
  sector: string;
  riskLevel: string;
  marketCap: string;
  confidence: string;
  timeHorizon: string;
  country: string;
  sortBy: string;
  sortOrder: string;
}

const INITIAL_FILTERS: FilterState = {
  recommendation: "",
  sector: "",
  riskLevel: "",
  marketCap: "",
  confidence: "",
  timeHorizon: "",
  country: "",
  sortBy: "confidence",
  sortOrder: "desc",
};

export function useRecommendationFilters() {
  const [filters, setFiltersState] = useState<FilterState>(INITIAL_FILTERS);

  const setFilter = useCallback(
    (key: string, value: string) => {
      setFiltersState((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const resetFilters = useCallback(() => {
    setFiltersState(INITIAL_FILTERS);
  }, []);

  const activeCount = Object.values(filters).filter((v) => v !== "" && v !== "confidence" && v !== "desc").length;

  const toApiFilters = useCallback(() => {
    const api: Record<string, string> = {};
    if (filters.recommendation) api.recommendation = filters.recommendation;
    if (filters.sector) api.sector = filters.sector;
    if (filters.riskLevel) api.risk_level = filters.riskLevel;
    if (filters.country) api.exchange = filters.country;
    if (filters.sortBy) api.sort_by = filters.sortBy;
    if (filters.sortOrder) api.sort_order = filters.sortOrder;
    return api;
  }, [filters]);

  return { filters, setFilter, resetFilters, activeCount, toApiFilters };
}
