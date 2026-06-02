"use client";

import { useState, useCallback } from "react";
import type { GoalSimulation } from "@/types/goals";

interface SimulationParams {
  monthlySIP: number;
  riskProfile: string;
  expectedReturns: number;
  duration: number;
  allocationStrategy?: string;
}

export function useGoalSimulation(goalTarget: number, goalCurrent: number) {
  const [params, setParams] = useState<SimulationParams>({
    monthlySIP: 5000,
    riskProfile: "medium",
    expectedReturns: 10,
    duration: 10,
    allocationStrategy: "balanced",
  });
  const [result, setResult] = useState<GoalSimulation>(() => simulate(goalTarget, goalCurrent, {
    monthlySIP: 5000,
    riskProfile: "medium",
    expectedReturns: 10,
    duration: 10,
  }));
  const [loading, setLoading] = useState(false);

  const updateParam = useCallback((key: keyof SimulationParams, value: number | string) => {
    setParams(prev => {
      const next = { ...prev, [key]: value };
      setResult(simulate(goalTarget, goalCurrent, next));
      return next;
    });
  }, [goalTarget, goalCurrent]);

  return { params, updateParam, result, loading };
}

function simulate(target: number, current: number, params: SimulationParams): GoalSimulation {
  const monthlyReturn = params.expectedReturns / 100 / 12;
  const months = params.duration * 12;
  const futureCorpus = current * Math.pow(1 + monthlyReturn, months) + params.monthlySIP * ((Math.pow(1 + monthlyReturn, months) - 1) / monthlyReturn) * (1 + monthlyReturn);
  const inflationRate = 0.06;
  const inflationImpact = target * Math.pow(1 + inflationRate, params.duration) - target;
  const successProb = Math.min(99, Math.max(1, Math.round((futureCorpus / (target * Math.pow(1 + inflationRate, params.duration))) * 100)));
  const projectedReturns = Math.round((Math.pow(futureCorpus / (current + params.monthlySIP * months), 1 / params.duration) - 1) * 100);

  return {
    successProbability: successProb,
    completionYear: successProb >= 100 ? new Date().getFullYear() + params.duration : new Date().getFullYear() + Math.ceil(params.duration * (target / Math.max(1, futureCorpus))),
    futureCorpus: Math.round(futureCorpus),
    inflationImpact: Math.round(inflationImpact),
    projectedReturns: Math.max(0, projectedReturns),
  };
}
