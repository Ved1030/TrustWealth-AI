-- TrustWealth AI Goal Intelligence Engine
-- Migration: Add tables for AI-powered financial planning
-- Run this in Supabase SQL Editor

-- =====================================================
-- GOAL DEPENDENCIES
-- Tracks relationships between goals (e.g., Emergency Fund -> House -> Retirement)
-- =====================================================
CREATE TABLE IF NOT EXISTS goal_dependencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  depends_on_goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  dependency_type TEXT DEFAULT 'sequential',
  strength DECIMAL(5,2) DEFAULT 1.0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(goal_id, depends_on_goal_id)
);

CREATE INDEX IF NOT EXISTS idx_goal_dependencies_user ON goal_dependencies(user_id);
CREATE INDEX IF NOT EXISTS idx_goal_dependencies_goal ON goal_dependencies(goal_id);
CREATE INDEX IF NOT EXISTS idx_goal_dependencies_depends ON goal_dependencies(depends_on_goal_id);

-- =====================================================
-- GOAL SIMULATIONS
-- Stores what-if simulation results for interactive scenarios
-- =====================================================
CREATE TABLE IF NOT EXISTS goal_simulations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  simulation_type TEXT NOT NULL,
  parameter_name TEXT NOT NULL,
  parameter_value DECIMAL(18,2) NOT NULL,
  original_probability DECIMAL(5,2) NOT NULL,
  simulated_probability DECIMAL(5,2) NOT NULL,
  probability_delta DECIMAL(5,2) NOT NULL DEFAULT 0,
  projected_corpus DECIMAL(18,2) DEFAULT 0,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goal_simulations_user ON goal_simulations(user_id);
CREATE INDEX IF NOT EXISTS idx_goal_simulations_goal ON goal_simulations(goal_id);

-- =====================================================
-- MONTE CARLO RESULTS
-- Comprehensive probability analysis from Monte Carlo simulations
-- =====================================================
CREATE TABLE IF NOT EXISTS monte_carlo_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  simulations_run INTEGER DEFAULT 10000,
  success_probability DECIMAL(5,2) DEFAULT 0,
  partial_success_probability DECIMAL(5,2) DEFAULT 0,
  failure_probability DECIMAL(5,2) DEFAULT 0,
  median_outcome DECIMAL(18,2) DEFAULT 0,
  best_case_outcome DECIMAL(18,2) DEFAULT 0,
  worst_case_outcome DECIMAL(18,2) DEFAULT 0,
  percentile_10 DECIMAL(18,2) DEFAULT 0,
  percentile_50 DECIMAL(18,2) DEFAULT 0,
  percentile_90 DECIMAL(18,2) DEFAULT 0,
  confidence_level DECIMAL(5,2) DEFAULT 0,
  std_deviation DECIMAL(18,2) DEFAULT 0,
  expected_return DECIMAL(5,2) DEFAULT 0,
  volatility DECIMAL(5,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_monte_carlo_user ON monte_carlo_results(user_id);
CREATE INDEX IF NOT EXISTS idx_monte_carlo_goal ON monte_carlo_results(goal_id);

-- =====================================================
-- LIFE EVENTS
-- Tracks major life events that impact financial planning
-- =====================================================
CREATE TABLE IF NOT EXISTS life_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  event_name TEXT NOT NULL,
  expected_date DATE NOT NULL,
  financial_impact DECIMAL(18,2) DEFAULT 0,
  impact_type TEXT DEFAULT 'positive',
  probability_impact DECIMAL(5,2) DEFAULT 0,
  description TEXT DEFAULT '',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_life_events_user ON life_events(user_id);
CREATE INDEX IF NOT EXISTS idx_life_events_goal ON life_events(goal_id);
CREATE INDEX IF NOT EXISTS idx_life_events_type ON life_events(event_type);

-- =====================================================
-- GOAL OPTIMIZER RESULTS
-- Stores multi-goal optimization outputs
-- =====================================================
CREATE TABLE IF NOT EXISTS goal_optimizer_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  total_available_sip DECIMAL(18,2) DEFAULT 0,
  total_required_sip DECIMAL(18,2) DEFAULT 0,
  monthly_gap DECIMAL(18,2) DEFAULT 0,
  overall_success_score DECIMAL(5,2) DEFAULT 0,
  funding_status TEXT DEFAULT 'underfunded',
  optimization_version INTEGER DEFAULT 1,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goal_optimizer_user ON goal_optimizer_results(user_id);

-- =====================================================
-- GOAL OPTIMIZER ALLOCATIONS
-- Per-goal allocation recommendations from optimizer
-- =====================================================
CREATE TABLE IF NOT EXISTS goal_optimizer_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  optimizer_id UUID NOT NULL REFERENCES goal_optimizer_results(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  priority_rank INTEGER NOT NULL,
  recommended_sip DECIMAL(18,2) DEFAULT 0,
  current_sip DECIMAL(18,2) DEFAULT 0,
  sip_adjustment DECIMAL(18,2) DEFAULT 0,
  allocation_percentage DECIMAL(5,2) DEFAULT 0,
  success_probability DECIMAL(5,2) DEFAULT 0,
  delay_suggestion INTEGER DEFAULT 0,
  goal_status TEXT DEFAULT 'on_track',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goal_opt_alloc_optimizer ON goal_optimizer_allocations(optimizer_id);
CREATE INDEX IF NOT EXISTS idx_goal_opt_alloc_goal ON goal_optimizer_allocations(goal_id);

-- =====================================================
-- GOAL STRESS TESTS
-- Stores stress test scenarios and results per goal
-- =====================================================
CREATE TABLE IF NOT EXISTS goal_stress_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  scenario_name TEXT NOT NULL,
  scenario_description TEXT DEFAULT '',
  market_decline_pct DECIMAL(5,2) DEFAULT 0,
  inflation_shock_pct DECIMAL(5,2) DEFAULT 0,
  return_reduction_pct DECIMAL(5,2) DEFAULT 0,
  original_probability DECIMAL(5,2) NOT NULL,
  stressed_probability DECIMAL(5,2) NOT NULL,
  impact_difference DECIMAL(5,2) NOT NULL DEFAULT 0,
  projected_corpus DECIMAL(18,2) DEFAULT 0,
  stressed_corpus DECIMAL(18,2) DEFAULT 0,
  recovery_sip_required DECIMAL(18,2) DEFAULT 0,
  severity TEXT DEFAULT 'medium',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goal_stress_goal ON goal_stress_tests(goal_id);
CREATE INDEX IF NOT EXISTS idx_goal_stress_user ON goal_stress_tests(user_id);

-- =====================================================
-- AI GOAL COACH
-- Stores AI-generated coaching advice per goal
-- =====================================================
CREATE TABLE IF NOT EXISTS ai_goal_coach (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  current_probability DECIMAL(5,2) DEFAULT 0,
  target_probability DECIMAL(5,2) DEFAULT 80,
  recommended_sip_increase DECIMAL(18,2) DEFAULT 0,
  recommended_goal_delay INTEGER DEFAULT 0,
  recommended_allocation_changes JSONB DEFAULT '{}',
  coach_message TEXT DEFAULT '',
  action_priority INTEGER DEFAULT 1,
  impact_score DECIMAL(5,2) DEFAULT 0,
  confidence_score DECIMAL(5,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_goal_coach_user ON ai_goal_coach(user_id);
CREATE INDEX IF NOT EXISTS idx_ai_goal_coach_goal ON ai_goal_coach(goal_id);
CREATE INDEX IF NOT EXISTS idx_ai_goal_coach_active ON ai_goal_coach(is_active);

-- =====================================================
-- GOAL ALERTS
-- Stores actionable alerts and notifications for goals
-- =====================================================
CREATE TABLE IF NOT EXISTS goal_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'medium',
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  metric_name TEXT DEFAULT '',
  metric_value DECIMAL(18,2) DEFAULT 0,
  threshold_value DECIMAL(18,2) DEFAULT 0,
  impact_description TEXT DEFAULT '',
  suggested_action TEXT DEFAULT '',
  is_read BOOLEAN DEFAULT false,
  is_dismissed BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goal_alerts_user ON goal_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_goal_alerts_goal ON goal_alerts(goal_id);
CREATE INDEX IF NOT EXISTS idx_goal_alerts_severity ON goal_alerts(severity);
CREATE INDEX IF NOT EXISTS idx_goal_alerts_read ON goal_alerts(is_read);

-- =====================================================
-- GOAL MILESTONES
-- Tracks progress milestones for each goal
-- =====================================================
CREATE TABLE IF NOT EXISTS goal_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  milestone_type TEXT DEFAULT 'progress',
  milestone_percentage DECIMAL(5,2) NOT NULL,
  milestone_label TEXT NOT NULL,
  is_achieved BOOLEAN DEFAULT false,
  achieved_date DATE,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goal_milestones_goal ON goal_milestones(goal_id);
CREATE INDEX IF NOT EXISTS idx_goal_milestones_user ON goal_milestones(user_id);

-- =====================================================
-- GOAL ACTIVITY LOG
-- Chronological log of all goal-related activities
-- =====================================================
CREATE TABLE IF NOT EXISTS goal_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL,
  activity_label TEXT NOT NULL,
  description TEXT DEFAULT '',
  metadata JSONB DEFAULT '{}',
  old_value TEXT DEFAULT '',
  new_value TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goal_activity_log_goal ON goal_activity_log(goal_id);
CREATE INDEX IF NOT EXISTS idx_goal_activity_log_user ON goal_activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_goal_activity_log_created ON goal_activity_log(created_at);

-- =====================================================
-- GOAL HEALTH HISTORY
-- Historical snapshots of goal health scores for trend analysis
-- =====================================================
CREATE TABLE IF NOT EXISTS goal_health_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
  overall_score DECIMAL(5,2) DEFAULT 0,
  savings_rate DECIMAL(5,2) DEFAULT 0,
  sip_consistency DECIMAL(5,2) DEFAULT 0,
  goal_progress DECIMAL(5,2) DEFAULT 0,
  diversification DECIMAL(5,2) DEFAULT 0,
  risk_alignment DECIMAL(5,2) DEFAULT 0,
  inflation_readiness DECIMAL(5,2) DEFAULT 0,
  breakdown JSONB DEFAULT '{}',
  snapshot_date DATE DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_goal_health_history_user ON goal_health_history(user_id);
CREATE INDEX IF NOT EXISTS idx_goal_health_history_goal ON goal_health_history(goal_id);
CREATE INDEX IF NOT EXISTS idx_goal_health_history_date ON goal_health_history(snapshot_date);

-- =====================================================
-- UPDATED AT TRIGGERS
-- =====================================================
CREATE TRIGGER update_monte_carlo_results_updated_at
  BEFORE UPDATE ON monte_carlo_results
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_life_events_updated_at
  BEFORE UPDATE ON life_events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ai_goal_coach_updated_at
  BEFORE UPDATE ON ai_goal_coach
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_goal_milestones_updated_at
  BEFORE UPDATE ON goal_milestones
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================
ALTER TABLE goal_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_simulations ENABLE ROW LEVEL SECURITY;
ALTER TABLE monte_carlo_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE life_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_optimizer_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_optimizer_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_stress_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_goal_coach ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_health_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_isolation ON goal_dependencies FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON goal_simulations FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON monte_carlo_results FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON life_events FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON goal_optimizer_results FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON goal_optimizer_allocations FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON goal_stress_tests FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON ai_goal_coach FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON goal_alerts FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON goal_milestones FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON goal_activity_log FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON goal_health_history FOR ALL USING (auth.uid() = user_id);
