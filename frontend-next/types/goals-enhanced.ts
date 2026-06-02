import type { Goal } from "./goals";

// =====================================================
// GOAL INTELLIGENCE TYPES
// =====================================================

export interface GoalDependency {
  id: string;
  user_id: string;
  goal_id: string;
  depends_on_goal_id: string;
  dependency_type: "sequential" | "parallel" | "conditional";
  strength: number;
  created_at: string;
  depends_on_goal?: Goal;
  goal?: Goal;
}

export interface GoalSimulation {
  id: string;
  user_id: string;
  goal_id: string;
  simulation_type: "sip_increase" | "goal_delay" | "allocation_change" | "return_adjustment";
  parameter_name: string;
  parameter_value: number;
  original_probability: number;
  simulated_probability: number;
  probability_delta: number;
  projected_corpus: number;
  description: string;
  created_at: string;
}

export interface MonteCarloResult {
  id: string;
  user_id: string;
  goal_id: string;
  simulations_run: number;
  success_probability: number;
  partial_success_probability: number;
  failure_probability: number;
  median_outcome: number;
  best_case_outcome: number;
  worst_case_outcome: number;
  percentile_10: number;
  percentile_50: number;
  percentile_90: number;
  confidence_level: number;
  std_deviation: number;
  expected_return: number;
  volatility: number;
  created_at: string;
  updated_at: string;
}

export interface LifeEvent {
  id: string;
  user_id: string;
  goal_id: string | null;
  event_type: "marriage" | "promotion" | "child_education" | "inheritance" | "career_change" | "health" | "other";
  event_name: string;
  expected_date: string;
  financial_impact: number;
  impact_type: "positive" | "negative" | "neutral";
  probability_impact: number;
  description: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface GoalOptimizerResult {
  id: string;
  user_id: string;
  total_available_sip: number;
  total_required_sip: number;
  monthly_gap: number;
  overall_success_score: number;
  funding_status: "funded" | "underfunded" | "overfunded";
  optimization_version: number;
  metadata: Record<string, any>;
  created_at: string;
  allocations?: GoalOptimizerAllocation[];
}

export interface GoalOptimizerAllocation {
  id: string;
  optimizer_id: string;
  goal_id: string;
  priority_rank: number;
  recommended_sip: number;
  current_sip: number;
  sip_adjustment: number;
  allocation_percentage: number;
  success_probability: number;
  delay_suggestion: number;
  goal_status: "on_track" | "needs_attention" | "critical" | "completed";
  created_at: string;
  goal?: Goal;
}

export interface GoalStressTest {
  id: string;
  user_id: string;
  goal_id: string;
  scenario_name: string;
  scenario_description: string;
  market_decline_pct: number;
  inflation_shock_pct: number;
  return_reduction_pct: number;
  original_probability: number;
  stressed_probability: number;
  impact_difference: number;
  projected_corpus: number;
  stressed_corpus: number;
  recovery_sip_required: number;
  severity: "low" | "medium" | "high" | "severe";
  created_at: string;
}

export interface AIGoalCoach {
  id: string;
  user_id: string;
  goal_id: string;
  current_probability: number;
  target_probability: number;
  recommended_sip_increase: number;
  recommended_goal_delay: number;
  recommended_allocation_changes: Record<string, number>;
  coach_message: string;
  action_priority: number;
  impact_score: number;
  confidence_score: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type AlertSeverity = "high" | "medium" | "low";

export interface GoalAlert {
  id: string;
  user_id: string;
  goal_id: string | null;
  alert_type: string;
  severity: AlertSeverity;
  title: string;
  description: string;
  metric_name: string;
  metric_value: number;
  threshold_value: number;
  impact_description: string;
  suggested_action: string;
  is_read: boolean;
  is_dismissed: boolean;
  created_at: string;
}

export interface GoalMilestone {
  id: string;
  user_id: string;
  goal_id: string;
  milestone_type: "progress" | "savings" | "investment" | "time";
  milestone_percentage: number;
  milestone_label: string;
  is_achieved: boolean;
  achieved_date: string | null;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface GoalActivityLog {
  id: string;
  user_id: string;
  goal_id: string | null;
  activity_type: "created" | "updated" | "modified" | "simulation" | "probability_changed" | "milestone" | "completed" | "alert";
  activity_label: string;
  description: string;
  metadata: Record<string, any>;
  old_value: string;
  new_value: string;
  created_at: string;
}

export interface GoalHealthHistory {
  id: string;
  user_id: string;
  goal_id: string | null;
  overall_score: number;
  savings_rate: number;
  sip_consistency: number;
  goal_progress: number;
  diversification: number;
  risk_alignment: number;
  inflation_readiness: number;
  breakdown: Record<string, any>;
  snapshot_date: string;
  created_at: string;
}

// =====================================================
// AGGREGATED DASHBOARD TYPES
// =====================================================

export interface DashboardFinancialFreedom {
  current_score: number;
  previous_score: number;
  change_percentage: number;
  trend: "up" | "down" | "stable";
  history: GoalHealthHistory[];
}

export interface DashboardGoalSuccessScore {
  overall_percentage: number;
  trend: number;
  confidence: number;
  total_goals: number;
  results: MonteCarloResult[];
}

export interface DashboardMonthlyGap {
  available_sip: number;
  required_sip: number;
  monthly_gap: number;
  funding_status: "funded" | "underfunded" | "overfunded";
  optimizer: GoalOptimizerResult | null;
}

export interface DashboardCoachSummary {
  actions: AIGoalCoach[];
  total_actions: number;
}

export interface GoalProbabilityBreakdown {
  success: number;
  partial: number;
  failure: number;
  confidence: number;
  simulations_run: number;
  median_outcome?: number;
  best_case_outcome?: number;
  worst_case_outcome?: number;
  percentile_10?: number;
  percentile_50?: number;
  percentile_90?: number;
}

export interface ScoreBreakdown {
  savings_rate: { score: number; label: string; contribution: "positive" | "negative" | "neutral" };
  time_horizon: { score: number; label: string; contribution: "positive" | "negative" | "neutral" };
  inflation_impact: { score: number; label: string; contribution: "positive" | "negative" | "neutral" };
  diversification: { score: number; label: string; contribution: "positive" | "negative" | "neutral" };
  risk_alignment: { score: number; label: string; contribution: "positive" | "negative" | "neutral" };
  investment_gap: { score: number; label: string; contribution: "positive" | "negative" | "neutral" };
}

export interface SimulationScenario {
  id: string;
  label: string;
  parameter: string;
  change: number;
  originalProb: number;
  simulatedProb: number;
  delta: number;
}

export interface StressTestScenario {
  id: string;
  name: string;
  originalProb: number;
  stressedProb: number;
  impact: number;
  projectedCorpus: number;
  stressedCorpus: number;
  severity: string;
}

export interface DependencyNode {
  id: string;
  name: string;
  probability: number;
  targetAmount: number;
  children: DependencyNode[];
}

export interface MilestoneData {
  percentage: number;
  label: string;
  achieved: boolean;
  achievedDate: string | null;
}

export interface ActivityItem {
  id: string;
  type: string;
  label: string;
  description: string;
  timestamp: string;
}

export interface AlertItem {
  id: string;
  severity: AlertSeverity;
  title: string;
  description: string;
  suggestedAction: string;
  timestamp: string;
}
