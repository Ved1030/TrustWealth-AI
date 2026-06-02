export type GoalType = "retirement" | "education" | "house" | "marriage" | "vacation" | "car" | "business" | "custom";
export type GoalCategory = "short_term" | "mid_term" | "long_term";
export type GoalPriority = "critical" | "important" | "optional";
export type RiskProfile = "conservative" | "moderate" | "aggressive";
export type GoalStatus = "active" | "completed" | "paused";
export type InsightType = "strength" | "weakness" | "opportunity" | "risk" | "analysis";
export type RecPriority = "high" | "medium" | "low";

export interface GoalProfile {
  id?: string;
  user_id: string;
  age: number;
  monthly_salary: number;
  other_income: number;
  monthly_expenses: number;
  emergency_fund: number;
  dependents: number;
  loan_amount: number;
  investment_experience: string;
  risk_profile: RiskProfile;
  created_at?: string;
  updated_at?: string;
}

export interface Goal {
  id: string;
  user_id: string;
  name: string;
  goal_type?: string;
  target_amount: number;
  current_amount: number;
  current_savings?: number;
  monthly_contribution: number;
  category: string;
  priority: string;
  risk_profile: string;
  target_date: string;
  status: GoalStatus;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface GoalProjection {
  id?: string;
  goal_id: string;
  projection_year: number;
  optimistic: number;
  realistic: number;
  pessimistic: number;
  required_value: number;
  inflation_adjusted: number;
}

export interface GoalRecommendation {
  id?: string;
  goal_id: string;
  recommendation_type: string;
  title: string;
  description: string;
  priority: string;
}

export interface GoalInsight {
  id?: string;
  user_id: string;
  goal_id: string;
  category: string;
  title: string;
  description: string;
  severity?: string;
  data?: any;
  created_at?: string;
}

export interface GoalOverview {
  total_goals: number;
  active_goals: number;
  total_future_wealth_target: number;
  achievement_probability: number;
  financial_freedom_score: number;
  required_monthly_sip: number;
  current_monthly_investment: number;
  additional_sip_needed: number;
  goal_risk_exposure: string;
  projected_corpus: number;
  target_corpus: number;
  goal_shortfall: number;
}

export interface GoalDashboardData {
  goal: Goal;
  projections: GoalProjection[];
  recommendations: GoalRecommendation[];
  achievement_probability: number;
  target_corpus: number;
  projected_corpus: number;
  goal_shortfall: number;
  goal_gap_percentage: number;
}

export interface GoalCreateResult {
  goal: Goal;
  projections: GoalProjection[];
  recommendations: GoalRecommendation[];
  insights: GoalInsight[];
  counts?: {
    goal_projections: number;
    goal_recommendations: number;
    goal_insights: number;
  };
}

export interface WhatIfResult {
  monthly_sip: number;
  target_amount: number;
  target_date: string;
  years_to_goal: number;
  projected_corpus: number;
  inflation_adjusted_target: number;
  success_probability: number;
  completion_year: number;
}

export interface AccelerationScenario {
  extra_sip: number;
  total_sip: number;
  projected_corpus: number;
  achievement_probability: number;
  years_saved: number;
  years_to_goal: number;
}

export interface AccelerationResult {
  scenarios: AccelerationScenario[];
  goal_id: string;
}

export interface DelayScenario {
  delay_years: number;
  remaining_years: number;
  projected_corpus: number;
  achievement_probability: number;
  reduced_sip: number | null;
  monthly_sip: number;
}

export interface DelayImpactResult {
  scenarios: DelayScenario[];
  goal_id: string;
}

export interface AssetAllocation {
  stocks: number;
  etf: number;
  mutual_funds: number;
  debt: number;
  gold: number;
  cash: number;
}

export interface StockRecommendation {
  symbol?: string;
  sector?: string;
  reason: string;
  allocation_pct?: number;
}

export interface StockRecommendations {
  add: StockRecommendation[];
  hold: StockRecommendation[];
  reduce: StockRecommendation[];
}

export interface ETFRecommendation {
  name: string;
  symbol: string;
  category: string;
  reason: string;
}

export interface MFRecommendation {
  name: string;
  category: string;
  reason: string;
  risk: string;
}

export interface AssetAllocationResult {
  allocation: AssetAllocation;
  stocks: StockRecommendations;
  etfs: ETFRecommendation[];
  mutual_funds: MFRecommendation[];
}

export interface GoalFormData {
  name: string;
  goal_type?: string;
  target_amount: number;
  target_date: string;
  category: string;
  monthly_contribution: number;
  current_amount: number;
  current_savings?: number;
  priority: GoalPriority;
  risk_profile: RiskProfile;
  notes?: string;
}

export interface ProfileFormData {
  age: number;
  monthly_salary: number;
  other_income: number;
  monthly_expenses: number;
  emergency_fund: number;
  dependents: number;
  loan_amount: number;
  investment_experience: string;
  risk_profile: RiskProfile;
}

// =====================================================
// ENHANCED GOAL TYPES
// =====================================================

export interface GoalHealthScore {
  overall: number;
  savings_rate: number;
  sip_consistency: number;
  goal_progress: number;
  diversification: number;
  risk_alignment: number;
  inflation_readiness: number;
}

export interface GoalRiskItem {
  id?: string;
  title: string;
  severity: "high" | "medium" | "low";
  description: string;
  data?: any;
}

export interface RoadmapMilestone {
  id?: string;
  title: string;
  year: number;
  description: string;
  data?: any;
}

export interface MultiGoalAnalysis {
  goal_id: string;
  name: string;
  target: number;
  current: number;
  years_remaining: number;
  monthly_sip: number;
  required_sip: number;
  projected_corpus: number;
  achievement_probability: number;
  priority: string;
  priority_score: number;
  urgency_score: number;
  gap_score: number;
  overall_score: number;
}

export interface MultiGoalOptimizerResult {
  goals: MultiGoalAnalysis[];
  total_monthly_sip: number;
  total_required_sip: number;
  total_surplus: number;
  sip_gap: number;
  priority_order: string[];
  recommendations: {
    type: string;
    title: string;
    description: string;
    goal_id?: string;
    data?: any;
  }[];
}

export interface AllocationPageData {
  allocation: AssetAllocation;
  stocks: StockRecommendations;
  etfs: ETFRecommendation[];
  mutual_funds: MFRecommendation[];
  expected_cagr: number;
  expected_corpus: number;
  goal_probability: number;
  current_allocation: Record<string, number>;
}

export interface GoalWealthProjection {
  projection_year: number;
  optimistic: number;
  realistic: number;
  pessimistic: number;
  required_value: number;
  inflation_adjusted: number;
}
