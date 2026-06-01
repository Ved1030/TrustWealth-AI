-- ============================================================
-- Goal Intelligence v2 — Full Schema
-- ============================================================
-- This migration recreates all 12 intelligence tables with
-- production-grade constraints, indexes, RLS, and auto-update
-- triggers.  Run this in the Supabase SQL Editor.
-- ============================================================
-- IMPORTANT: Column names match the backend code exactly.
-- Verify with the compatibility report after applying.
-- ============================================================

-- Drop existing tables (order independent with CASCADE)
DROP TABLE IF EXISTS goal_optimizer_allocations CASCADE;
DROP TABLE IF EXISTS goal_optimizer_results CASCADE;
DROP TABLE IF EXISTS monte_carlo_results CASCADE;
DROP TABLE IF EXISTS goal_activity_log CASCADE;
DROP TABLE IF EXISTS goal_dependencies CASCADE;
DROP TABLE IF EXISTS life_events CASCADE;
DROP TABLE IF EXISTS goal_alerts CASCADE;
DROP TABLE IF EXISTS goal_milestones CASCADE;
DROP TABLE IF EXISTS goal_simulations CASCADE;
DROP TABLE IF EXISTS goal_stress_tests CASCADE;
DROP TABLE IF EXISTS ai_goal_coach CASCADE;
DROP TABLE IF EXISTS goal_health_history CASCADE;

-- ============================================================
-- 1. Goal Health History
--    Code: supabase_service.py lines 1659-1671
--    INSERT keys: user_id, goal_id, overall_score, savings_rate,
--          sip_consistency, goal_progress, diversification,
--          risk_alignment, inflation_readiness, snapshot_date, breakdown
--    SELECT: filter user_id+goal_id, order snapshot_date DESC
-- ============================================================
CREATE TABLE goal_health_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
  overall_score DECIMAL(5,2),
  savings_rate DECIMAL(5,2),
  sip_consistency DECIMAL(5,2),
  goal_progress DECIMAL(5,2),
  diversification DECIMAL(5,2),
  risk_alignment DECIMAL(5,2),
  inflation_readiness DECIMAL(5,2),
  snapshot_date DATE,
  breakdown JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 2. AI Goal Coach
--    Code: supabase_service.py lines 1473-1486
--    INSERT keys: user_id, goal_id, current_probability,
--          target_probability, recommended_sip_increase,
--          recommended_goal_delay, recommended_allocation_changes,
--          coach_message, action_priority, impact_score,
--          confidence_score, is_active
--    UPDATE: is_active = False (before insert for same goal_id)
--    SELECT: filter goal_id+is_active OR user_id+is_active
--            order created_at DESC or impact_score DESC
-- ============================================================
CREATE TABLE ai_goal_coach (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  current_probability DECIMAL(5,2),
  target_probability DECIMAL(5,2) DEFAULT 80,
  recommended_sip_increase DECIMAL(12,2) DEFAULT 0,
  recommended_goal_delay INTEGER DEFAULT 0,
  recommended_allocation_changes JSONB DEFAULT '{}',
  coach_message TEXT DEFAULT '',
  action_priority INTEGER DEFAULT 1,
  impact_score DECIMAL(5,2) DEFAULT 0,
  confidence_score DECIMAL(5,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 3. Goal Alerts
--    Code: supabase_service.py lines 1517-1529
--    INSERT keys: user_id, goal_id, alert_type, severity, title,
--          description, metric_name, metric_value, threshold_value,
--          impact_description, suggested_action
--    UPDATE: is_dismissed = True (dismiss), is_read = True (mark read)
--    SELECT: filter user_id+is_dismissed, order created_at DESC
-- ============================================================
CREATE TABLE goal_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL,
  severity TEXT DEFAULT 'medium',
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  metric_name TEXT DEFAULT '',
  metric_value DECIMAL(18,2) DEFAULT 0,
  threshold_value DECIMAL(18,2) DEFAULT 0,
  impact_description TEXT DEFAULT '',
  suggested_action TEXT DEFAULT '',
  is_dismissed BOOLEAN DEFAULT FALSE,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 4. Goal Milestones
--    Code: supabase_service.py lines 1576-1585
--    INSERT keys: user_id, goal_id, milestone_type,
--          milestone_percentage, milestone_label, is_achieved,
--          achieved_date, description
--    SELECT: filter goal_id, order milestone_percentage ASC
-- ============================================================
CREATE TABLE goal_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  milestone_type TEXT DEFAULT 'progress',
  milestone_percentage DECIMAL(5,2),
  milestone_label TEXT DEFAULT '',
  is_achieved BOOLEAN DEFAULT FALSE,
  achieved_date DATE,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 5. Goal Simulations
--    Code: supabase_service.py lines 1196-1207
--    INSERT keys: user_id, goal_id, simulation_type, parameter_name,
--          parameter_value, original_probability, simulated_probability,
--          probability_delta, projected_corpus, description
--    SELECT: filter goal_id, order probability_delta DESC
-- ============================================================
CREATE TABLE goal_simulations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  simulation_type TEXT NOT NULL,
  parameter_name TEXT DEFAULT '',
  parameter_value DECIMAL(12,2) DEFAULT 0,
  original_probability DECIMAL(5,2) DEFAULT 0,
  simulated_probability DECIMAL(5,2) DEFAULT 0,
  probability_delta DECIMAL(5,2) DEFAULT 0,
  projected_corpus DECIMAL(18,2) DEFAULT 0,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 6. Goal Stress Tests
--    Code: supabase_service.py lines 1420-1435
--    INSERT keys: user_id, goal_id, scenario_name,
--          scenario_description, market_decline_pct,
--          inflation_shock_pct, return_reduction_pct,
--          original_probability, stressed_probability,
--          impact_difference, projected_corpus, stressed_corpus,
--          recovery_sip_required, severity
--    SELECT: filter goal_id
-- ============================================================
CREATE TABLE goal_stress_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  scenario_name TEXT NOT NULL,
  scenario_description TEXT DEFAULT '',
  market_decline_pct DECIMAL(5,2) DEFAULT 0,
  inflation_shock_pct DECIMAL(5,2) DEFAULT 0,
  return_reduction_pct DECIMAL(5,2) DEFAULT 0,
  original_probability DECIMAL(5,2) DEFAULT 0,
  stressed_probability DECIMAL(5,2) DEFAULT 0,
  impact_difference DECIMAL(5,2) DEFAULT 0,
  projected_corpus DECIMAL(18,2) DEFAULT 0,
  stressed_corpus DECIMAL(18,2) DEFAULT 0,
  recovery_sip_required DECIMAL(12,2) DEFAULT 0,
  severity TEXT DEFAULT 'medium',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 7. Life Events
--    Code: supabase_service.py lines 1291-1302
--    INSERT keys: user_id, goal_id, event_type, event_name,
--          expected_date, financial_impact, impact_type,
--          probability_impact, description, is_active
--    UPDATE: event_type, event_name, expected_date,
--            financial_impact, impact_type, probability_impact,
--            description, is_active
--    SELECT: filter user_id+is_active, order expected_date ASC
--    DELETE: by id
-- ============================================================
CREATE TABLE life_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  event_name TEXT DEFAULT '',
  expected_date DATE,
  financial_impact DECIMAL(18,2) DEFAULT 0,
  impact_type TEXT DEFAULT 'positive',
  probability_impact DECIMAL(5,2) DEFAULT 0,
  description TEXT DEFAULT '',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 8. Goal Dependencies
--    Code: supabase_service.py lines 1158-1164
--    INSERT keys: user_id, goal_id, depends_on_goal_id,
--          dependency_type, strength
--    SELECT: filter user_id (with foreign key joins)
--    DELETE: by id
-- ============================================================
CREATE TABLE goal_dependencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  depends_on_goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  dependency_type TEXT DEFAULT 'sequential',
  strength DECIMAL(5,2) DEFAULT 1.00,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 9. Goal Activity Log
--    Code: supabase_service.py lines 1614-1623
--    INSERT keys: user_id, goal_id, activity_type, activity_label,
--          description, metadata, old_value, new_value
--    SELECT: filter goal_id, order created_at DESC, limit 50
-- ============================================================
CREATE TABLE goal_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
  activity_type TEXT NOT NULL,
  activity_label TEXT DEFAULT '',
  description TEXT DEFAULT '',
  metadata JSONB DEFAULT '{}',
  old_value TEXT DEFAULT '',
  new_value TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 10. Monte Carlo Results
--     Code: supabase_service.py lines 1245-1262
--     INSERT keys: user_id, goal_id, simulations_run,
--           success_probability, partial_success_probability,
--           failure_probability, median_outcome, best_case_outcome,
--           worst_case_outcome, percentile_10, percentile_50,
--           percentile_90, confidence_level, std_deviation,
--           expected_return, volatility
--     SELECT: filter user_id OR goal_id, order created_at DESC
-- ============================================================
CREATE TABLE monte_carlo_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
  simulations_run INTEGER DEFAULT 10000,
  success_probability DECIMAL(5,2),
  partial_success_probability DECIMAL(5,2),
  failure_probability DECIMAL(5,2),
  median_outcome DECIMAL(18,2),
  best_case_outcome DECIMAL(18,2),
  worst_case_outcome DECIMAL(18,2),
  percentile_10 DECIMAL(18,2),
  percentile_50 DECIMAL(18,2),
  percentile_90 DECIMAL(18,2),
  confidence_level DECIMAL(5,2),
  std_deviation DECIMAL(18,2),
  expected_return DECIMAL(18,2),
  volatility DECIMAL(18,2),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 11. Goal Optimizer Results
--     Code: supabase_service.py lines 1354-1363
--     INSERT keys: user_id, total_available_sip, total_required_sip,
--           monthly_gap, overall_success_score, funding_status,
--           optimization_version, metadata
--     SELECT: filter user_id, order created_at DESC, limit 1
--     NOTE: No goal_id column — this is a user-level table.
-- ============================================================
CREATE TABLE goal_optimizer_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  total_available_sip DECIMAL(12,2) DEFAULT 0,
  total_required_sip DECIMAL(12,2) DEFAULT 0,
  monthly_gap DECIMAL(12,2) DEFAULT 0,
  overall_success_score DECIMAL(5,2),
  funding_status TEXT DEFAULT 'underfunded',
  optimization_version INTEGER DEFAULT 1,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- 12. Goal Optimizer Allocations
--     Code: supabase_service.py lines 1386-1397
--     INSERT keys: optimizer_id, goal_id, priority_rank,
--           recommended_sip, current_sip, sip_adjustment,
--           allocation_percentage, success_probability,
--           delay_suggestion, goal_status
--     SELECT: filter optimizer_id, order priority_rank ASC
-- ============================================================
CREATE TABLE goal_optimizer_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  optimizer_id UUID NOT NULL REFERENCES goal_optimizer_results(id) ON DELETE CASCADE,
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  priority_rank INTEGER NOT NULL,
  recommended_sip DECIMAL(12,2) DEFAULT 0,
  current_sip DECIMAL(12,2) DEFAULT 0,
  sip_adjustment DECIMAL(12,2) DEFAULT 0,
  allocation_percentage DECIMAL(5,2) DEFAULT 0,
  success_probability DECIMAL(5,2) DEFAULT 0,
  delay_suggestion INTEGER DEFAULT 0,
  goal_status TEXT DEFAULT 'on_track'
);

-- ============================================================
-- PERFORMANCE INDEXES
-- ============================================================

CREATE INDEX idx_goal_health_history_user ON goal_health_history(user_id);
CREATE INDEX idx_goal_health_history_goal ON goal_health_history(goal_id);
CREATE INDEX idx_goal_health_history_date ON goal_health_history(snapshot_date DESC);

CREATE INDEX idx_ai_goal_coach_user ON ai_goal_coach(user_id);
CREATE INDEX idx_ai_goal_coach_goal ON ai_goal_coach(goal_id);
CREATE INDEX idx_ai_goal_coach_active ON ai_goal_coach(is_active);
CREATE INDEX idx_ai_goal_coach_impact ON ai_goal_coach(impact_score DESC);
CREATE INDEX idx_ai_goal_coach_created ON ai_goal_coach(created_at DESC);

CREATE INDEX idx_goal_alerts_user ON goal_alerts(user_id);
CREATE INDEX idx_goal_alerts_goal ON goal_alerts(goal_id);
CREATE INDEX idx_goal_alerts_type ON goal_alerts(alert_type);
CREATE INDEX idx_goal_alerts_severity ON goal_alerts(severity);
CREATE INDEX idx_goal_alerts_dismissed ON goal_alerts(is_dismissed);
CREATE INDEX idx_goal_alerts_created ON goal_alerts(created_at DESC);

CREATE INDEX idx_goal_milestones_user ON goal_milestones(user_id);
CREATE INDEX idx_goal_milestones_goal ON goal_milestones(goal_id);
CREATE INDEX idx_goal_milestones_pct ON goal_milestones(milestone_percentage);
CREATE INDEX idx_goal_milestones_achieved ON goal_milestones(is_achieved);

CREATE INDEX idx_goal_simulations_user ON goal_simulations(user_id);
CREATE INDEX idx_goal_simulations_goal ON goal_simulations(goal_id);
CREATE INDEX idx_goal_simulations_type ON goal_simulations(simulation_type);
CREATE INDEX idx_goal_simulations_delta ON goal_simulations(probability_delta DESC);

CREATE INDEX idx_goal_stress_tests_user ON goal_stress_tests(user_id);
CREATE INDEX idx_goal_stress_tests_goal ON goal_stress_tests(goal_id);
CREATE INDEX idx_goal_stress_tests_scenario ON goal_stress_tests(scenario_name);

CREATE INDEX idx_life_events_user ON life_events(user_id);
CREATE INDEX idx_life_events_goal ON life_events(goal_id);
CREATE INDEX idx_life_events_type ON life_events(event_type);
CREATE INDEX idx_life_events_active ON life_events(is_active);
CREATE INDEX idx_life_events_date ON life_events(expected_date);

CREATE INDEX idx_goal_dependencies_user ON goal_dependencies(user_id);
CREATE INDEX idx_goal_dependencies_goal ON goal_dependencies(goal_id);
CREATE INDEX idx_goal_dependencies_depends ON goal_dependencies(depends_on_goal_id);
CREATE INDEX idx_goal_dependencies_type ON goal_dependencies(dependency_type);

CREATE INDEX idx_goal_activity_log_user ON goal_activity_log(user_id);
CREATE INDEX idx_goal_activity_log_goal ON goal_activity_log(goal_id);
CREATE INDEX idx_goal_activity_log_type ON goal_activity_log(activity_type);
CREATE INDEX idx_goal_activity_log_created ON goal_activity_log(created_at DESC);

CREATE INDEX idx_monte_carlo_results_user ON monte_carlo_results(user_id);
CREATE INDEX idx_monte_carlo_results_goal ON monte_carlo_results(goal_id);
CREATE INDEX idx_monte_carlo_results_created ON monte_carlo_results(created_at DESC);

CREATE INDEX idx_goal_optimizer_results_user ON goal_optimizer_results(user_id);
CREATE INDEX idx_goal_optimizer_results_created ON goal_optimizer_results(created_at DESC);

CREATE INDEX idx_goal_optimizer_allocations_opt ON goal_optimizer_allocations(optimizer_id);
CREATE INDEX idx_goal_optimizer_allocations_goal ON goal_optimizer_allocations(goal_id);
CREATE INDEX idx_goal_optimizer_allocations_rank ON goal_optimizer_allocations(priority_rank);

-- ============================================================
-- COMPOSITE INDEXES (for common filter patterns)
-- ============================================================
CREATE INDEX idx_goal_health_history_user_goal ON goal_health_history(user_id, goal_id);
CREATE INDEX idx_ai_goal_coach_goal_active ON ai_goal_coach(goal_id, is_active);
CREATE INDEX idx_ai_goal_coach_user_active ON ai_goal_coach(user_id, is_active);
CREATE INDEX idx_goal_alerts_user_dismissed ON goal_alerts(user_id, is_dismissed);
CREATE INDEX idx_life_events_user_active ON life_events(user_id, is_active);

-- ============================================================
-- AUTO-UPDATE TRIGGERS (for tables with updated_at)
-- ============================================================
CREATE TRIGGER update_ai_goal_coach_updated_at
  BEFORE UPDATE ON ai_goal_coach
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_goal_alerts_updated_at
  BEFORE UPDATE ON goal_alerts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_goal_milestones_updated_at
  BEFORE UPDATE ON goal_milestones
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_life_events_updated_at
  BEFORE UPDATE ON life_events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_monte_carlo_results_updated_at
  BEFORE UPDATE ON monte_carlo_results
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_goal_optimizer_results_updated_at
  BEFORE UPDATE ON goal_optimizer_results
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
ALTER TABLE goal_health_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_goal_coach ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_simulations ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_stress_tests ENABLE ROW LEVEL SECURITY;
ALTER TABLE life_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_dependencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE monte_carlo_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_optimizer_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_optimizer_allocations ENABLE ROW LEVEL SECURITY;

-- User isolation policies (direct user_id column)
CREATE POLICY user_isolation ON goal_health_history
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON ai_goal_coach
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON goal_alerts
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON goal_milestones
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON goal_simulations
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON goal_stress_tests
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON life_events
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON goal_dependencies
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON goal_activity_log
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON monte_carlo_results
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON goal_optimizer_results
  FOR ALL USING (auth.uid() = user_id);

-- goal_optimizer_allocations: no direct user_id, join through optimizer_results
CREATE POLICY user_isolation ON goal_optimizer_allocations
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM goal_optimizer_results
      WHERE goal_optimizer_results.id = goal_optimizer_allocations.optimizer_id
      AND goal_optimizer_results.user_id = auth.uid()
    )
  );

-- ============================================================
-- TABLE COMMENTS
-- ============================================================
COMMENT ON TABLE goal_health_history IS 'Time-series health snapshots: overall_score, savings_rate, sip_consistency, goal_progress, diversification, risk_alignment, inflation_readiness';
COMMENT ON TABLE ai_goal_coach IS 'AI coaching insights: probability assessment, SIP recommendations, allocation suggestions, impact scoring';
COMMENT ON TABLE goal_alerts IS 'Actionable alerts: SIP gaps, diversification risks, progress shortfalls, portfolio issues';
COMMENT ON TABLE goal_milestones IS 'Goal progress milestones at 25/50/75/100% funding thresholds';
COMMENT ON TABLE goal_simulations IS 'What-if scenario simulations: SIP changes, risk profile shifts, timeline extensions';
COMMENT ON TABLE goal_stress_tests IS 'Stress test scenarios: market declines, inflation shocks, return reductions';
COMMENT ON TABLE life_events IS 'Life events impacting goals: expected date, financial impact, probability';
COMMENT ON TABLE goal_dependencies IS 'Inter-goal dependency graph: sequential/parallel relationships with strength scores';
COMMENT ON TABLE goal_activity_log IS 'Audit trail: goal creation, analysis generation, update history';
COMMENT ON TABLE monte_carlo_results IS 'Monte Carlo simulations: success/failure probabilities, percentile outcomes, confidence levels';
COMMENT ON TABLE goal_optimizer_results IS 'Cross-goal SIP optimizer: funding gaps, success scores, per-user optimization results';
COMMENT ON TABLE goal_optimizer_allocations IS 'Per-goal allocation from optimizer: priority rank, SIP adjustments, delay suggestions';
