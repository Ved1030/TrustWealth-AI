"use client";

import { useState, useEffect, useCallback } from "react";
import type { GoalForecast, WealthProjection, Goal } from "@/types/goals";

function calculateForecast(goal: Goal): GoalForecast {
  const yearsRemaining = Math.max(1, (new Date(goal.deadline).getTime() - Date.now()) / (365.25 * 86400000));
  const monthlyReturn = (goal.riskProfile === "high" ? 0.12 : goal.riskProfile === "medium" ? 0.1 : 0.07) / 12;
  const inflationRate = 0.06;
  const neededMonthly = (goal.target * (1 + inflationRate * yearsRemaining) - goal.current * Math.pow(1 + monthlyReturn, yearsRemaining * 12)) / ((Math.pow(1 + monthlyReturn, yearsRemaining * 12) - 1) / monthlyReturn);
  const confidence = Math.min(100, Math.round(((goal.current / goal.target) * 0.3 + (goal.monthlySIP / Math.max(1, neededMonthly)) * 0.4 + (goal.riskProfile === "medium" ? 0.2 : 0.15)) * 100));
  const health = confidence >= 70 ? "strong" : confidence >= 40 ? "moderate" : "weak";
  const projectedCorpus = goal.current * Math.pow(1 + monthlyReturn, yearsRemaining * 12) + goal.monthlySIP * ((Math.pow(1 + monthlyReturn, yearsRemaining * 12) - 1) / monthlyReturn) * (1 + monthlyReturn);

  return {
    completionDate: new Date(Date.now() + yearsRemaining * 365.25 * 86400000).toLocaleDateString("en-US", { year: "numeric", month: "short" }),
    health,
    confidence,
    inflationAdjustedTarget: Math.round(goal.target * Math.pow(1 + inflationRate, yearsRemaining)),
    monthlySIPRequired: Math.round(Math.max(0, neededMonthly)),
    riskExposure: goal.riskProfile,
    projectedCorpus: Math.round(projectedCorpus),
    recommendation: health === "weak"
      ? `Increase SIP by ₹${Math.round(Math.max(0, neededMonthly - goal.monthlySIP))}/month`
      : health === "moderate"
        ? "Consider extending duration by 2 years"
        : "Goal is on track — maintain current strategy",
  };
}

function calculateProjection(goal: Goal): WealthProjection[] {
  const years = Math.max(5, Math.ceil((new Date(goal.deadline).getTime() - Date.now()) / (365.25 * 86400000)));
  const projection: WealthProjection[] = [];
  const baseReturn = goal.riskProfile === "high" ? 0.14 : goal.riskProfile === "medium" ? 0.11 : 0.08;
  const inflationRate = 0.06;

  for (let y = 0; y <= years; y += 1) {
    const months = y * 12;
    const currentPath = goal.current * Math.pow(1 + 0.08 / 12, months * 12) + goal.monthlySIP * ((Math.pow(1 + 0.08 / 12, months * 12) - 1) / (0.08 / 12));
    const requiredPath = goal.target * (y / years);
    const optimisticPath = goal.current * Math.pow(1 + (baseReturn + 0.04) / 12, months * 12) + goal.monthlySIP * ((Math.pow(1 + (baseReturn + 0.04) / 12, months * 12) - 1) / ((baseReturn + 0.04) / 12));
    const realisticPath = goal.current * Math.pow(1 + baseReturn / 12, months * 12) + goal.monthlySIP * ((Math.pow(1 + baseReturn / 12, months * 12) - 1) / (baseReturn / 12));
    const pessimisticPath = goal.current * Math.pow(1 + (baseReturn - 0.04) / 12, months * 12) + goal.monthlySIP * ((Math.pow(1 + (baseReturn - 0.04) / 12, months * 12) - 1) / ((baseReturn - 0.04) / 12));
    const inflationAdjusted = goal.target * Math.pow(1 + inflationRate, y);

    projection.push({
      year: new Date().getFullYear() + y,
      currentTrajectory: Math.round(currentPath),
      requiredTrajectory: Math.round(requiredPath),
      optimistic: Math.round(optimisticPath),
      realistic: Math.round(realisticPath),
      pessimistic: Math.round(pessimisticPath),
      inflationAdjusted: Math.round(inflationAdjusted),
    });
  }
  return projection;
}

function calculateOverview(goals: Goal[]) {
  const totalTarget = goals.reduce((sum, g) => sum + g.target, 0);
  const totalCurrent = goals.reduce((sum, g) => sum + g.current, 0);
  const weights = goals.map(g => {
    const yearsRemaining = Math.max(1, (new Date(g.deadline).getTime() - Date.now()) / (365.25 * 86400000));
    const monthlyReturn = (g.riskProfile === "high" ? 0.12 : g.riskProfile === "medium" ? 0.1 : 0.07) / 12;
    const projected = g.current * Math.pow(1 + monthlyReturn, yearsRemaining * 12) + g.monthlySIP * ((Math.pow(1 + monthlyReturn, yearsRemaining * 12) - 1) / monthlyReturn) * (1 + monthlyReturn);
    return { target: g.target, projected };
  });
  const overallProb = Math.min(99, Math.round(weights.reduce((sum, w) => sum + (w.projected / Math.max(1, w.target)), 0) / weights.length * 100));
  const monthlyTotal = goals.reduce((sum, g) => sum + g.monthlySIP, 0);
  const inflationAdjustedTarget = Math.round(totalTarget * Math.pow(1.06, 5));

  return {
    totalGoals: goals.length,
    activeGoals: goals.filter(g => g.current < g.target).length,
    totalFutureWealthTarget: inflationAdjustedTarget,
    aiSuccessProbability: overallProb,
    financialFreedomScore: Math.round(overallProb * 0.7 + (totalCurrent / Math.max(1, totalTarget)) * 30),
    monthlyInvestmentRequired: monthlyTotal,
    goalRiskExposure: overallProb >= 70 ? "low" as const : overallProb >= 40 ? "medium" as const : "high" as const,
  };
}

export function useGoalForecast(goals: Goal[]) {
  const [forecasts, setForecasts] = useState<Map<string, GoalForecast>>(new Map());
  const [projections, setProjections] = useState<Map<string, WealthProjection[]>>(new Map());
  const [overview, setOverview] = useState(calculateOverview(goals));
  const [loading, setLoading] = useState(true);

  const recalculate = useCallback(() => {
    setLoading(true);
    const newForecasts = new Map<string, GoalForecast>();
    const newProjections = new Map<string, WealthProjection[]>();
    for (const goal of goals) {
      newForecasts.set(goal.id, calculateForecast(goal));
      newProjections.set(goal.id, calculateProjection(goal));
    }
    setForecasts(newForecasts);
    setProjections(newProjections);
    setOverview(calculateOverview(goals));
    setLoading(false);
  }, [goals]);

  useEffect(() => { recalculate(); }, [recalculate]);

  return { forecasts, projections, overview, loading, recalculate };
}
