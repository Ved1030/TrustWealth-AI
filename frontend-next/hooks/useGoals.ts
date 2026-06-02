"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import type {
  Goal,
  GoalProfile,
  GoalOverview,
  GoalInsight,
  GoalFormData,
  ProfileFormData,
  GoalCreateResult,
  GoalHealthScore,
  GoalRiskItem,
  RoadmapMilestone,
  MultiGoalOptimizerResult,
  AllocationPageData,
} from "@/types/goals";
import {
  apiGetGoalOverview,
  apiGetUserGoals,
  apiSaveGoalProfile,
  apiGetGoalProfile,
  apiCreateGoal,
  apiGetGoalInsights,
  apiUpdateGoal,
  apiDeleteGoal,
  apiGetGoalHealthScore,
  apiGetGoalRiskAnalysis,
  apiGetGoalRoadmap,
  apiMultiGoalOptimizer,
  apiGetAllocationPageData,
  apiRegenerateGoalCascade,
  apiGenerateGoalAnalysis,
} from "@/services/goal";

export function useGoals() {
  const { user } = useAuth();
  const userId = String(user?.id || "");

  const [goals, setGoals] = useState<Goal[]>([]);
  const [profile, setProfile] = useState<GoalProfile | null>(null);
  const [overview, setOverview] = useState<GoalOverview | null>(null);
  const [insights, setInsights] = useState<GoalInsight[]>([]);
  const [healthScores, setHealthScores] = useState<Map<string, GoalHealthScore>>(new Map());
  const [riskAnalyses, setRiskAnalyses] = useState<Map<string, GoalRiskItem[]>>(new Map());
  const [roadmaps, setRoadmaps] = useState<Map<string, RoadmapMilestone[]>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadedRef = useRef(false);
  const regenAttemptedRef = useRef(false);

  // Simple in-memory cache to avoid refetching on re-renders
  const cacheRef = useRef<Map<string, { data: any; timestamp: number }>>(new Map());
  const CACHE_TTL = 30000; // 30 seconds

  const getCached = useCallback(async <T>(key: string, fetcher: () => Promise<T>): Promise<T> => {
    const cached = cacheRef.current.get(key);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return cached.data as T;
    }
    const data = await fetcher();
    cacheRef.current.set(key, { data, timestamp: Date.now() });
    return data;
  }, []);

  const invalidateCache = useCallback(() => {
    cacheRef.current.clear();
  }, []);

  const refresh = useCallback(async () => {
    if (!userId) return;
    console.log("[GOALS] === LOAD START ===");
    setLoading(true);
    try {
      const data = await apiGetUserGoals(userId);
      setGoals(data.goals || []);
      setProfile(data.profile);
      console.log("[GOALS] === LOADED === goals:", data.goals?.length, "profile:", !!data.profile);

      if (data.goals && data.goals.length > 0) {
        try {
          const overviewData = await apiGetGoalOverview(userId);
          setOverview(overviewData);
        } catch (e) {
          console.warn("[GOALS] Overview load failed:", e);
        }

        // Load insights
        try {
          const ins = await apiGetGoalInsights(userId);
          setInsights(ins || []);

          // Load per-goal data: health scores, risk analysis, roadmaps
          const goalIds = data.goals.map(g => g.id);
          const healthResults = await Promise.allSettled(
            goalIds.map(id => apiGetGoalHealthScore(id))
          );
          const riskResults = await Promise.allSettled(
            goalIds.map(id => apiGetGoalRiskAnalysis(id))
          );
          const roadmapResults = await Promise.allSettled(
            goalIds.map(id => apiGetGoalRoadmap(id))
          );

          const newHealthScores = new Map<string, GoalHealthScore>();
          const newRiskAnalyses = new Map<string, GoalRiskItem[]>();
          const newRoadmaps = new Map<string, RoadmapMilestone[]>();

          goalIds.forEach((id, i) => {
            if (healthResults[i].status === "fulfilled" && healthResults[i].value) {
              newHealthScores.set(id, healthResults[i].value);
            }
            if (riskResults[i].status === "fulfilled") {
              newRiskAnalyses.set(id, riskResults[i].value);
            }
            if (roadmapResults[i].status === "fulfilled") {
              newRoadmaps.set(id, roadmapResults[i].value);
            }
          });

          setHealthScores(newHealthScores);
          setRiskAnalyses(newRiskAnalyses);
          setRoadmaps(newRoadmaps);

          // Auto-regenerate missing data for existing goals (run once per session)
          if (!regenAttemptedRef.current && data.goals.length > 0) {
            const totalInsights = (ins || []).length;
            const totalHealth = newHealthScores.size;
            const totalRisk = [...newRiskAnalyses.values()].some(r => r.length > 0) ? 1 : 0;
            const totalRoadmap = [...newRoadmaps.values()].some(r => r.length > 0) ? 1 : 0;

            console.log(`[GOALS] Data check: insights=${totalInsights}, health_scores=${totalHealth}, risk_analyses=${totalRisk}, roadmaps=${totalRoadmap}`);

            const needsRegen = totalInsights === 0 || totalHealth === 0 || totalRisk === 0 || totalRoadmap === 0;

            if (needsRegen) {
              regenAttemptedRef.current = true;
              console.log("[GOALS] Missing data detected! Regenerating cascade for all goals...");
              try {
                await Promise.all(data.goals.map(g => apiRegenerateGoalCascade(g.id, userId)));
                // Also run comprehensive goal analysis
                await Promise.allSettled(data.goals.map(g => apiGenerateGoalAnalysis(g.id, userId)));
                console.log("[GOALS] Regeneration complete, refetching all data...");
                // Re-fetch everything after regeneration
                const ins2 = await apiGetGoalInsights(userId);
                setInsights(ins2 || []);

                // Re-fetch per-goal data
                const healthResults2 = await Promise.allSettled(
                  goalIds.map(id => apiGetGoalHealthScore(id))
                );
                const riskResults2 = await Promise.allSettled(
                  goalIds.map(id => apiGetGoalRiskAnalysis(id))
                );
                const roadmapResults2 = await Promise.allSettled(
                  goalIds.map(id => apiGetGoalRoadmap(id))
                );
                const newHealthScores2 = new Map<string, GoalHealthScore>();
                const newRiskAnalyses2 = new Map<string, GoalRiskItem[]>();
                const newRoadmaps2 = new Map<string, RoadmapMilestone[]>();
                goalIds.forEach((id, i) => {
                  if (healthResults2[i].status === "fulfilled" && healthResults2[i].value) {
                    newHealthScores2.set(id, healthResults2[i].value);
                  }
                  if (riskResults2[i].status === "fulfilled") {
                    newRiskAnalyses2.set(id, riskResults2[i].value);
                  }
                  if (roadmapResults2[i].status === "fulfilled") {
                    newRoadmaps2.set(id, roadmapResults2[i].value);
                  }
                });
                setHealthScores(newHealthScores2);
                setRiskAnalyses(newRiskAnalyses2);
                setRoadmaps(newRoadmaps2);

                // Also refetch overview
                try {
                  const overviewData2 = await apiGetGoalOverview(userId);
                  setOverview(overviewData2);
                } catch (_) {}
              } catch (e) {
                console.warn("[GOALS] Auto-regeneration failed:", e);
              }
            }
          }
        } catch (e) {
          console.warn("[GOALS] Insights load failed:", e);
        }
      } else {
        setOverview(null);
        setInsights([]);
        setHealthScores(new Map());
        setRiskAnalyses(new Map());
        setRoadmaps(new Map());
      }

      setError(null);
    } catch (e: any) {
      console.error("[GOALS] Load error:", e);
      setError(e?.message || "Failed to load goals");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId || loadedRef.current) return;
    loadedRef.current = true;
    refresh();
  }, [userId, refresh]);

  const saveProfile = useCallback(async (data: ProfileFormData): Promise<GoalProfile> => {
    setError(null);
    const result = await apiSaveGoalProfile(userId, data);
    setProfile(result);
    return result;
  }, [userId]);

  const createGoal = useCallback(async (data: GoalFormData): Promise<GoalCreateResult> => {
    setError(null);
    try {
      const result = await apiCreateGoal(userId, data);
      await refresh();
      return result;
    } catch (e: any) {
      setError(e?.message || "Failed to create goal");
      throw e;
    }
  }, [userId, refresh]);

  const updateGoal = useCallback(async (goalId: string, data: Partial<GoalFormData>): Promise<void> => {
    setError(null);
    try {
      await apiUpdateGoal(goalId, userId, data);
      await refresh();
    } catch (e: any) {
      setError(e?.message || "Failed to update goal");
      throw e;
    }
  }, [userId, refresh]);

  const deleteGoal = useCallback(async (goalId: string): Promise<void> => {
    setError(null);
    try {
      await apiDeleteGoal(goalId);
      await refresh();
    } catch (e: any) {
      setError(e?.message || "Failed to delete goal");
      throw e;
    }
  }, [refresh]);

  const hasPortfolio = useCallback(async (): Promise<boolean> => {
    try {
      const { apiGetPortfolio } = await import("@/services/portfolio");
      const data: any = await apiGetPortfolio(userId);
      return data?.holdings?.length > 0;
    } catch {
      return false;
    }
  }, [userId]);

  const getHealthScore = useCallback(async (goalId: string): Promise<GoalHealthScore | null> => {
    // Check local state first, fall back to cache/api
    const local = healthScores.get(goalId);
    if (local) return local;
    try {
      const result = await getCached(`health_${goalId}`, () => apiGetGoalHealthScore(goalId));
      if (result) {
        setHealthScores(prev => new Map(prev).set(goalId, result));
      }
      return result;
    } catch { return null; }
  }, [healthScores, getCached]);

  const getRiskAnalysis = useCallback(async (goalId: string): Promise<GoalRiskItem[]> => {
    const local = riskAnalyses.get(goalId);
    if (local && local.length > 0) return local;
    try {
      const result = await getCached(`risk_${goalId}`, () => apiGetGoalRiskAnalysis(goalId));
      if (result) {
        setRiskAnalyses(prev => new Map(prev).set(goalId, result));
      }
      return result || [];
    } catch { return []; }
  }, [riskAnalyses, getCached]);

  const getRoadmap = useCallback(async (goalId: string): Promise<RoadmapMilestone[]> => {
    const local = roadmaps.get(goalId);
    if (local && local.length > 0) return local;
    try {
      const result = await getCached(`roadmap_${goalId}`, () => apiGetGoalRoadmap(goalId));
      if (result) {
        setRoadmaps(prev => new Map(prev).set(goalId, result));
      }
      return result || [];
    } catch { return []; }
  }, [roadmaps, getCached]);

  const multiOptimize = useCallback(async (): Promise<MultiGoalOptimizerResult | null> => {
    try {
      return await getCached(`multi_opt_${userId}`, () => apiMultiGoalOptimizer(userId));
    } catch { return null; }
  }, [userId, getCached]);

  const getAllocationPage = useCallback(async (goalId: string): Promise<AllocationPageData | null> => {
    try {
      return await getCached(`alloc_${goalId}`, () => apiGetAllocationPageData(userId, goalId));
    } catch { return null; }
  }, [userId, getCached]);

  // Expose per-goal data lookups for convenience
  const getGoalHealthScore = useCallback((goalId: string): GoalHealthScore | null => {
    return healthScores.get(goalId) || null;
  }, [healthScores]);

  const getGoalRiskAnalysis = useCallback((goalId: string): GoalRiskItem[] => {
    return riskAnalyses.get(goalId) || [];
  }, [riskAnalyses]);

  const getGoalRoadmap = useCallback((goalId: string): RoadmapMilestone[] => {
    return roadmaps.get(goalId) || [];
  }, [roadmaps]);

  return {
    goals,
    profile,
    overview,
    insights,
    loading,
    error,
    hasGoals: goals.length > 0,
    hasProfile: profile !== null,
    refresh,
    saveProfile,
    createGoal,
    updateGoal,
    deleteGoal,
    hasPortfolio,
    getHealthScore,
    getRiskAnalysis,
    getRoadmap,
    multiOptimize,
    getAllocationPage,
    invalidateCache,
    // New per-goal data accessors
    getGoalHealthScore,
    getGoalRiskAnalysis,
    getGoalRoadmap,
    healthScores,
    riskAnalyses,
    roadmaps,
  };
}
