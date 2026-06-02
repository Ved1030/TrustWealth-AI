import api from "./api";
import type {
  GoalDependency,
  GoalSimulation,
  MonteCarloResult,
  LifeEvent,
  GoalOptimizerResult,
  GoalStressTest,
  AIGoalCoach,
  GoalAlert,
  GoalMilestone,
  GoalActivityLog,
  GoalHealthHistory,
  DashboardFinancialFreedom,
  DashboardGoalSuccessScore,
  DashboardMonthlyGap,
  DashboardCoachSummary,
  GoalProbabilityBreakdown,
  ScoreBreakdown,
} from "@/types/goals-enhanced";

export async function fetchFinancialFreedomScore(userId: string): Promise<DashboardFinancialFreedom | null> {
  const resp: any = await api.get(`/goal-intelligence/financial-freedom/${userId}`);
  return resp?.data ?? null;
}

export async function fetchGoalSuccessScore(userId: string): Promise<DashboardGoalSuccessScore | null> {
  const resp: any = await api.get(`/goal-intelligence/success-score/${userId}`);
  return resp?.data ?? null;
}

export async function fetchMonthlyGapAnalysis(userId: string): Promise<DashboardMonthlyGap | null> {
  const resp: any = await api.get(`/goal-intelligence/monthly-gap/${userId}`);
  return resp?.data ?? null;
}

export async function fetchAICoachSummary(userId: string): Promise<DashboardCoachSummary | null> {
  const resp: any = await api.get(`/goal-intelligence/coach-summary/${userId}`);
  return resp?.data ?? null;
}

export async function fetchMonteCarloProbability(goalId: string): Promise<GoalProbabilityBreakdown | null> {
  const resp: any = await api.get(`/goal-intelligence/monte-carlo/${goalId}`);
  return resp?.data ?? null;
}

export async function fetchScoreBreakdown(goalId: string): Promise<ScoreBreakdown | null> {
  const resp: any = await api.get(`/goal-intelligence/score-breakdown/${goalId}`);
  return resp?.data ?? null;
}

export async function fetchAICoach(goalId: string): Promise<AIGoalCoach | null> {
  const resp: any = await api.get(`/goal-intelligence/coach/${goalId}`);
  return resp?.data ?? null;
}

export async function fetchGoalSimulations(goalId: string): Promise<GoalSimulation[]> {
  const resp: any = await api.get(`/goal-intelligence/simulations/${goalId}`);
  return resp?.data ?? [];
}

export async function fetchGoalStressTests(goalId: string): Promise<GoalStressTest[]> {
  const resp: any = await api.get(`/goal-intelligence/stress-tests/${goalId}`);
  return resp?.data ?? [];
}

export async function fetchLifeEvents(userId: string): Promise<LifeEvent[]> {
  const resp: any = await api.get(`/goal-intelligence/life-events/${userId}`);
  return resp?.data ?? [];
}

export async function saveLifeEvent(event: Partial<LifeEvent>): Promise<LifeEvent | null> {
  const resp: any = await api.post("/goal-intelligence/life-events", event);
  return resp?.data ?? null;
}

export async function fetchGoalDependencies(userId: string): Promise<GoalDependency[]> {
  const resp: any = await api.get(`/goal-intelligence/dependencies/${userId}`);
  return resp?.data ?? [];
}

export async function fetchGoalMilestones(goalId: string): Promise<GoalMilestone[]> {
  const resp: any = await api.get(`/goal-intelligence/milestones/${goalId}`);
  return resp?.data ?? [];
}

export async function fetchGoalActivityLog(goalId: string): Promise<GoalActivityLog[]> {
  const resp: any = await api.get(`/goal-intelligence/activity-log/${goalId}`);
  return resp?.data ?? [];
}

export async function fetchGoalAlerts(userId: string): Promise<GoalAlert[]> {
  const resp: any = await api.get(`/goal-intelligence/alerts/${userId}`);
  return resp?.data ?? [];
}

export async function dismissAlert(alertId: string): Promise<void> {
  await api.patch(`/goal-intelligence/alerts/${alertId}/dismiss`);
}

export async function markAlertRead(alertId: string): Promise<void> {
  await api.patch(`/goal-intelligence/alerts/${alertId}/read`);
}

export async function fetchOptimizerData(userId: string): Promise<GoalOptimizerResult | null> {
  const resp: any = await api.get(`/goal-intelligence/optimizer/${userId}`);
  return resp?.data ?? null;
}

export async function fetchGoalHealthHistory(userId: string, limit = 12): Promise<GoalHealthHistory[]> {
  const resp: any = await api.get(`/goal-intelligence/health-history/${userId}`, { params: { limit } });
  return resp?.data ?? [];
}

export async function fetchAllMonteCarloResults(userId: string): Promise<MonteCarloResult[]> {
  const resp: any = await api.get(`/goal-intelligence/all-monte-carlo/${userId}`);
  return resp?.data ?? [];
}

export async function generateGoalIntelligence(goalId: string, userId: string): Promise<{
  goal_id: string;
  generated: string[];
  errors: string[];
  has_errors: boolean;
}> {
  const resp: any = await api.post(`/goal-intelligence/generate/${goalId}`, { user_id: userId });
  return resp?.data ?? { goal_id: goalId, generated: [], errors: [], has_errors: false };
}
