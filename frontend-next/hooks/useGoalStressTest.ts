"use client";

import { useState, useCallback } from "react";
import type { StressTestResult } from "@/types/goals";

interface StressScenario {
  id: string;
  name: string;
  description: string;
  impact: {
    returnReduction: number;
    incomeReduction: number;
    expenseIncrease: number;
  };
}

const SCENARIOS: StressScenario[] = [
  { id: "market-crash", name: "Market Crash", description: "30% market decline with 2-year recovery", impact: { returnReduction: 0.3, incomeReduction: 0, expenseIncrease: 0 } },
  { id: "inflation-spike", name: "Inflation Spike", description: "Inflation rises to 12% for 3 years", impact: { returnReduction: 0.05, incomeReduction: 0, expenseIncrease: 0.06 } },
  { id: "salary-cut", name: "Salary Reduction", description: "20% salary cut for 1 year", impact: { returnReduction: 0, incomeReduction: 0.2, expenseIncrease: 0 } },
  { id: "emergency", name: "Emergency Expense", description: "₹5L unexpected expense", impact: { returnReduction: 0, incomeReduction: 0, expenseIncrease: 0.15 } },
  { id: "recession", name: "Recession", description: "Prolonged recession with job loss risk", impact: { returnReduction: 0.4, incomeReduction: 0.15, expenseIncrease: 0.05 } },
];

function runStressTest(scenario: StressScenario, target: number, current: number, monthlySIP: number, riskProfile: string): StressTestResult {
  const monthlyReturn = (riskProfile === "high" ? 0.12 : riskProfile === "medium" ? 0.1 : 0.07) / 12;
  const adjustedReturn = monthlyReturn * (1 - scenario.impact.returnReduction);
  const adjustedSIP = monthlySIP * (1 - scenario.impact.incomeReduction);
  const adjustedExpenseMultiplier = 1 + scenario.impact.expenseIncrease;
  const years = 10;
  const months = years * 12;
  const projectedNormal = current * Math.pow(1 + monthlyReturn, months) + monthlySIP * ((Math.pow(1 + monthlyReturn, months) - 1) / monthlyReturn) * (1 + monthlyReturn);
  const projectedStress = (current * adjustedExpenseMultiplier) * Math.pow(1 + adjustedReturn, months) + adjustedSIP * ((Math.pow(1 + adjustedReturn, months) - 1) / adjustedReturn) * (1 + adjustedReturn);
  const survivalProb = Math.min(99, Math.max(1, Math.round((projectedStress / Math.max(1, projectedNormal)) * 100)));
  const delayYears = survivalProb < 50 ? 5 : survivalProb < 75 ? 3 : 1;
  const inflationRate = 0.06;
  const inflatedTarget = target * Math.pow(1 + inflationRate, years);
  const deficit = Math.max(0, inflatedTarget - projectedStress);
  const monthlyRecovery = deficit > 0 ? Math.round(deficit / months) : 0;

  return {
    scenario: scenario.name,
    survivalProbability: survivalProb,
    delayImpact: delayYears === 1 ? `Minimal impact (${delayYears} year delay)` : `Significant delay (${delayYears} years projected)`,
    requiredRecoverySIP: monthlyRecovery,
  };
}

export function useGoalStressTest(goalTarget: number, goalCurrent: number, monthlySIP: number, riskProfile: string) {
  const [activeScenario, setActiveScenario] = useState(SCENARIOS[0].id);
  const [results, setResults] = useState<Map<string, StressTestResult>>(() => {
    const m = new Map<string, StressTestResult>();
    for (const s of SCENARIOS) m.set(s.id, runStressTest(s, goalTarget, goalCurrent, monthlySIP, riskProfile));
    return m;
  });
  const [loading, setLoading] = useState(false);

  const runScenario = useCallback((scenarioId: string) => {
    setLoading(true);
    setActiveScenario(scenarioId);
    const scenario = SCENARIOS.find(s => s.id === scenarioId);
    if (scenario) {
      setResults(prev => {
        const next = new Map(prev);
        next.set(scenarioId, runStressTest(scenario, goalTarget, goalCurrent, monthlySIP, riskProfile));
        return next;
      });
    }
    setLoading(false);
  }, [goalTarget, goalCurrent, monthlySIP, riskProfile]);

  const runAll = useCallback(() => {
    setLoading(true);
    const newResults = new Map<string, StressTestResult>();
    for (const s of SCENARIOS) {
      newResults.set(s.id, runStressTest(s, goalTarget, goalCurrent, monthlySIP, riskProfile));
    }
    setResults(newResults);
    setLoading(false);
  }, [goalTarget, goalCurrent, monthlySIP, riskProfile]);

  return { scenarios: SCENARIOS, activeScenario, results, loading, runScenario, runAll };
}
