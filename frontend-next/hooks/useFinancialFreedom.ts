"use client";

import { useState, useMemo } from "react";
import type { Goal, FinancialFreedomScore } from "@/types/goals";

interface FIParams {
  monthlyExpenses: number;
  currentSavings: number;
  monthlyIncome: number;
  withdrawalRate: number;
}

function calculateFreedom(params: FIParams, goals: Goal[]): FinancialFreedomScore {
  const savingsRate = Math.round((params.monthlyIncome - params.monthlyExpenses) / params.monthlyIncome * 100);
  const annualExpenses = params.monthlyExpenses * 12;
  const fiNumber = annualExpenses / (params.withdrawalRate / 100);
  const totalGoalCurrent = goals.reduce((s, g) => s + g.current, 0);
  const totalSavings = params.currentSavings + totalGoalCurrent;
  const fiProgress = Math.min(100, Math.round((totalSavings / fiNumber) * 100));
  const annualReturn = 0.08;
  const monthlySave = params.monthlyIncome - params.monthlyExpenses;
  const yearsToFI = fiNumber <= totalSavings ? 0 : Math.ceil(Math.log(1 + (fiNumber - totalSavings) * annualReturn / 12 / (monthlySave + monthlySave * annualReturn / 12)) / Math.log(1 + annualReturn / 12) / 12);
  const freedomAge = Math.min(100, new Date().getFullYear() + yearsToFI);
  const retirementGoal = goals.find(g => g.type === "retirement");
  const retirementReadiness = retirementGoal ? Math.min(100, Math.round((retirementGoal.current / retirementGoal.target) * 100)) : 0;

  return {
    freedomAge: Math.max(new Date().getFullYear(), freedomAge),
    passiveIncome: Math.round(fiNumber * (params.withdrawalRate / 100)),
    annualExpenses,
    savingsRate,
    fiProgress,
    retirementReadiness,
  };
}

export function useFinancialFreedom(goals: Goal[]) {
  const [params, setParams] = useState<FIParams>({
    monthlyExpenses: 50000,
    currentSavings: 500000,
    monthlyIncome: 150000,
    withdrawalRate: 4,
  });

  const score = useMemo(() => calculateFreedom(params, goals), [params, goals]);

  const updateParam = (key: keyof FIParams, value: number) => {
    setParams(prev => ({ ...prev, [key]: value }));
  };

  return { score, params, updateParam };
}
