"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import type {
  DashboardFinancialFreedom,
  DashboardGoalSuccessScore,
  DashboardMonthlyGap,
  DashboardCoachSummary,
  GoalProbabilityBreakdown,
  ScoreBreakdown,
  GoalSimulation,
  GoalStressTest,
  LifeEvent,
  GoalDependency,
  GoalMilestone,
  GoalActivityLog,
  GoalAlert,
  AIGoalCoach,
  GoalOptimizerResult,
  MonteCarloResult,
} from "@/types/goals-enhanced";
import type { Goal } from "@/types/goals";
import {
  fetchFinancialFreedomScore,
  fetchGoalSuccessScore,
  fetchMonthlyGapAnalysis,
  fetchAICoachSummary,
  fetchMonteCarloProbability,
  fetchScoreBreakdown,
  fetchAICoach,
  fetchGoalSimulations,
  fetchGoalStressTests,
  fetchLifeEvents,
  saveLifeEvent,
  fetchGoalDependencies,
  fetchGoalMilestones,
  fetchGoalActivityLog,
  fetchGoalAlerts,
  fetchOptimizerData,
  fetchAllMonteCarloResults,
  dismissAlert,
  markAlertRead,
  generateGoalIntelligence,
} from "@/services/goal-intelligence";

export function useGoalIntelligence(userId: string, goals?: Goal[]) {
  const [freedomScore, setFreedomScore] = useState<DashboardFinancialFreedom | null>(null);
  const [successScore, setSuccessScore] = useState<DashboardGoalSuccessScore | null>(null);
  const [monthlyGap, setMonthlyGap] = useState<DashboardMonthlyGap | null>(null);
  const [coachSummary, setCoachSummary] = useState<DashboardCoachSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const generatedRef = useRef(false);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const [freedom, success, gap, coach] = await Promise.all([
        fetchFinancialFreedomScore(userId),
        fetchGoalSuccessScore(userId),
        fetchMonthlyGapAnalysis(userId),
        fetchAICoachSummary(userId),
      ]);
      setFreedomScore(freedom);
      setSuccessScore(success);
      setMonthlyGap(gap);
      setCoachSummary(coach);

      // Auto-generate intelligence for all goals if dashboard data is missing
      const hasData = freedom || success || gap || coach;
      if (!hasData && goals && goals.length > 0 && !generatedRef.current) {
        generatedRef.current = true;
        const genResults = await Promise.allSettled(
          goals.map(g => generateGoalIntelligence(g.id, userId))
        );
        const generated = genResults.filter(r => r.status === 'fulfilled' && (r.value as any)?.generated?.length > 0).length;
        if (generated > 0) {
          // Re-fetch dashboard data after generation
          const [f2, s2, g2, c2] = await Promise.all([
            fetchFinancialFreedomScore(userId),
            fetchGoalSuccessScore(userId),
            fetchMonthlyGapAnalysis(userId),
            fetchAICoachSummary(userId),
          ]);
          setFreedomScore(f2);
          setSuccessScore(s2);
          setMonthlyGap(g2);
          setCoachSummary(c2);
        }
      }

      if (process.env.NODE_ENV === 'development') {
        console.log('[GoalIntelligence] Dashboard API responses:', {
          freedom, success, gap, coach,
          freedomData: JSON.stringify(freedom),
          successData: JSON.stringify(success),
          gapData: JSON.stringify(gap),
          coachData: JSON.stringify(coach),
        });
      }
    } catch (e) {
      console.warn("[GoalIntelligence] Dashboard load error:", e);
    }
    setLoading(false);
  }, [userId, goals]);

  useEffect(() => {
    if (!userId) return;
    refresh();
  }, [userId, refresh]);

  return { freedomScore, successScore, monthlyGap, coachSummary, loading, refresh };
}

export function useGoalDetailIntelligence(goalId: string, userId?: string) {
  const [probability, setProbability] = useState<GoalProbabilityBreakdown | null>(null);
  const [scoreBreakdown, setScoreBreakdown] = useState<ScoreBreakdown | null>(null);
  const [aiCoach, setAiCoach] = useState<AIGoalCoach | null>(null);
  const [simulations, setSimulations] = useState<GoalSimulation[]>([]);
  const [stressTests, setStressTests] = useState<GoalStressTest[]>([]);
  const [milestones, setMilestones] = useState<GoalMilestone[]>([]);
  const [activityLog, setActivityLog] = useState<GoalActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const generationAttempted = useRef(false);

  const refresh = useCallback(async () => {
    if (!goalId) return;
    setLoading(true);
    try {
      const [prob, breakdown, coach, sims, stress, miles, logs] = await Promise.all([
        fetchMonteCarloProbability(goalId),
        fetchScoreBreakdown(goalId),
        fetchAICoach(goalId),
        fetchGoalSimulations(goalId),
        fetchGoalStressTests(goalId),
        fetchGoalMilestones(goalId),
        fetchGoalActivityLog(goalId),
      ]);
      if (prob) setProbability(prob);
      if (breakdown) setScoreBreakdown(breakdown);
      if (coach) setAiCoach(coach);
      if (sims.length > 0) setSimulations(sims);
      if (stress.length > 0) setStressTests(stress);
      if (miles.length > 0) setMilestones(miles);
      if (logs.length > 0) setActivityLog(logs);

      // Auto-generate intelligence if data is missing and userId is provided
      const hasData = prob || breakdown || coach || sims.length > 0 || stress.length > 0 || miles.length > 0 || logs.length > 0;
      if (!hasData && userId && !generationAttempted.current) {
        generationAttempted.current = true;
        setGenerating(true);
        try {
          const genResult = await generateGoalIntelligence(goalId, userId);
          if (genResult.generated.length > 0) {
            // Re-fetch after generation
            const [prob2, breakdown2, coach2, sims2, stress2, miles2, logs2] = await Promise.all([
              fetchMonteCarloProbability(goalId),
              fetchScoreBreakdown(goalId),
              fetchAICoach(goalId),
              fetchGoalSimulations(goalId),
              fetchGoalStressTests(goalId),
              fetchGoalMilestones(goalId),
              fetchGoalActivityLog(goalId),
            ]);
            if (prob2) setProbability(prob2);
            if (breakdown2) setScoreBreakdown(breakdown2);
            if (coach2) setAiCoach(coach2);
            if (sims2.length > 0) setSimulations(sims2);
            if (stress2.length > 0) setStressTests(stress2);
            if (miles2.length > 0) setMilestones(miles2);
            if (logs2.length > 0) setActivityLog(logs2);
          }
          if (genResult.has_errors) {
            console.warn("[GoalDetailIntelligence] Generation had errors:", genResult.errors);
          }
        } catch (genError) {
          console.warn("[GoalDetailIntelligence] Generation failed:", genError);
        }
        setGenerating(false);
      }
    } catch (e) {
      console.warn("[GoalDetailIntelligence] Load error:", e);
    }
    setLoading(false);
  }, [goalId, userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return {
    probability, scoreBreakdown, aiCoach,
    simulations, stressTests, milestones,
    activityLog, loading, generating, refresh,
  };
}

export function useGoalData(userId: string) {
  const [lifeEvents, setLifeEvents] = useState<LifeEvent[]>([]);
  const [dependencies, setDependencies] = useState<GoalDependency[]>([]);
  const [alerts, setAlerts] = useState<GoalAlert[]>([]);
  const [optimizer, setOptimizer] = useState<GoalOptimizerResult | null>(null);
  const [mcResults, setMcResults] = useState<MonteCarloResult[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const [events, deps, alertData, optData, mcData] = await Promise.all([
        fetchLifeEvents(userId),
        fetchGoalDependencies(userId),
        fetchGoalAlerts(userId),
        fetchOptimizerData(userId),
        fetchAllMonteCarloResults(userId),
      ]);
      setLifeEvents(events ?? []);
      setDependencies(deps ?? []);
      setAlerts(alertData ?? []);
      setOptimizer(optData);
      setMcResults(mcData ?? []);
      if (process.env.NODE_ENV === 'development') {
        console.log('[GoalData] API responses:', {
          userId, eventsCount: events?.length ?? 0, depsCount: deps?.length ?? 0,
          alertsCount: alertData?.length ?? 0, hasOptimizer: !!optData,
          mcCount: mcData?.length ?? 0,
        });
      }
    } catch (e) {
      console.warn("[GoalData] Load error:", e);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const addLifeEvent = useCallback(async (event: Partial<LifeEvent>) => {
    const result = await saveLifeEvent({ ...event, user_id: userId });
    if (result) {
      setLifeEvents(prev => [result, ...prev]);
    }
    return result;
  }, [userId]);

  const handleDismissAlert = useCallback(async (alertId: string) => {
    await dismissAlert(alertId);
    setAlerts(prev => prev.filter(a => a.id !== alertId));
  }, []);

  const handleMarkRead = useCallback(async (alertId: string) => {
    await markAlertRead(alertId);
    setAlerts(prev => prev.map(a => a.id === alertId ? { ...a, is_read: true } : a));
  }, []);

  return {
    lifeEvents, dependencies, alerts, optimizer, mcResults,
    loading, refresh, addLifeEvent, dismissAlert: handleDismissAlert,
    markAlertRead: handleMarkRead,
  };
}
