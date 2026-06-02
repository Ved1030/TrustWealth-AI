import api from "./api";
import type {
  GoalOverview,
  GoalDashboardData,
  GoalCreateResult,
  GoalProjection,
  GoalRecommendation,
  GoalInsight,
  GoalProfile,
  WhatIfResult,
  AccelerationResult,
  DelayImpactResult,
  AssetAllocationResult,
  Goal,
  ProfileFormData,
  GoalFormData,
  GoalHealthScore,
  GoalRiskItem,
  RoadmapMilestone,
  MultiGoalOptimizerResult,
  AllocationPageData,
} from "@/types/goals";

export async function apiGetGoalOverview(userId: string): Promise<GoalOverview> {
  const resp: any = await api.get(`/goals/overview/${userId}`);
  return resp?.data || null;
}

export async function apiGetUserGoals(userId: string): Promise<{ goals: Goal[]; profile: GoalProfile | null }> {
  const resp: any = await api.get(`/goals/user/${userId}`);
  return resp?.data || { goals: [], profile: null };
}

export async function apiSaveGoalProfile(userId: string, data: ProfileFormData): Promise<GoalProfile> {
  const resp: any = await api.post("/goals/profile", { user_id: userId, ...data });
  return resp?.data;
}

export async function apiGetGoalProfile(userId: string): Promise<GoalProfile | null> {
  const resp: any = await api.get(`/goals/profile/${userId}`);
  return resp?.data || null;
}

export async function apiCreateGoal(userId: string, data: GoalFormData): Promise<GoalCreateResult> {
  const resp: any = await api.post("/goals/create", { user_id: userId, ...data });
  return resp?.data;
}

export async function apiGetGoalDashboard(goalId: string, userId: string): Promise<GoalDashboardData> {
  const resp: any = await api.get(`/goals/${goalId}/dashboard`, { params: { user_id: userId } });
  return resp?.data;
}

export async function apiGetGoalProjections(goalId: string): Promise<GoalProjection[]> {
  const resp: any = await api.get(`/goals/${goalId}/projections`);
  return resp?.data || [];
}

export async function apiGetGoalRecommendations(goalId: string): Promise<GoalRecommendation[]> {
  const resp: any = await api.get(`/goals/${goalId}/recommendations`);
  return resp?.data || [];
}

export async function apiGetGoalInsights(userId: string): Promise<GoalInsight[]> {
  const resp: any = await api.get(`/goals/insights/${userId}`);
  return resp?.data || [];
}

export async function apiGetAssetAllocation(userId: string, goalId: string): Promise<AssetAllocationResult> {
  const resp: any = await api.get(`/goals/asset-allocation/${userId}/${goalId}`);
  return resp?.data;
}

export async function apiRunWhatIf(goalId: string, userId: string, params: {
  monthly_sip?: number;
  target_amount?: number;
  target_date?: string;
}): Promise<WhatIfResult> {
  const resp: any = await api.post(`/goals/${goalId}/what-if`, { user_id: userId, ...params });
  return resp?.data;
}

export async function apiRunAcceleration(goalId: string, userId: string, extraSip: number): Promise<AccelerationResult> {
  const resp: any = await api.post(`/goals/${goalId}/acceleration`, { user_id: userId, extra_sip: extraSip });
  return resp?.data;
}

export async function apiRunDelayImpact(goalId: string, userId: string, delayYears: number): Promise<DelayImpactResult> {
  const resp: any = await api.post(`/goals/${goalId}/delay-impact`, { user_id: userId, delay_years: delayYears });
  return resp?.data;
}

export async function apiUpdateGoal(goalId: string, userId: string, data: Partial<GoalFormData>): Promise<any> {
  const resp: any = await api.put(`/goals/${goalId}`, { user_id: userId, ...data });
  return resp?.data;
}

export async function apiDeleteGoal(goalId: string): Promise<boolean> {
  const resp: any = await api.delete(`/goals/${goalId}`);
  return resp?.data?.deleted || false;
}

export async function apiGetGoalHealthScore(goalId: string): Promise<GoalHealthScore | null> {
  const resp: any = await api.get(`/goals/${goalId}/health-score`);
  return resp?.data || null;
}

export async function apiGetGoalRiskAnalysis(goalId: string): Promise<GoalRiskItem[]> {
  const resp: any = await api.get(`/goals/${goalId}/risk-analysis`);
  return resp?.data || [];
}

export async function apiGetGoalRoadmap(goalId: string): Promise<RoadmapMilestone[]> {
  const resp: any = await api.get(`/goals/${goalId}/roadmap`);
  return resp?.data || [];
}

export async function apiMultiGoalOptimizer(userId: string): Promise<MultiGoalOptimizerResult | null> {
  const resp: any = await api.post("/goals/multi-optimize", { user_id: userId });
  return resp?.data || null;
}

export async function apiGetAllocationPageData(userId: string, goalId: string): Promise<AllocationPageData | null> {
  const resp: any = await api.get(`/goals/allocation/${userId}/${goalId}`);
  return resp?.data || null;
}

export async function apiRegenerateGoalCascade(goalId: string, userId: string): Promise<any> {
  const resp: any = await api.post(`/goals/${goalId}/regenerate`, { user_id: userId });
  return resp?.data || null;
}

export async function apiGenerateGoalAnalysis(goalId: string, userId: string): Promise<any> {
  const resp: any = await api.post(`/goals/${goalId}/generate/analysis`, { user_id: userId });
  return resp?.data || null;
}

export async function apiGetGoalInsightsByGoalId(goalId: string): Promise<GoalInsight[]> {
  const resp: any = await api.get(`/goals/${goalId}/insights`);
  return resp?.data || [];
}

export async function simulateGoal(
  category: string,
  targetAmount: number,
  periodYears: number,
  monthlyInvestment: number
): Promise<void> {
  // Mock simulation delay to simulate backend computation
  await new Promise((resolve) => setTimeout(resolve, 800));
}

