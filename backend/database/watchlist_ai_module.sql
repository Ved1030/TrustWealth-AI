-- =====================================================
-- TRUSTWEALTH AI — WATCHLIST 2.0 MODULE
-- Complete schema for AI-powered watchlist intelligence
-- =====================================================
-- Run this in Supabase SQL Editor
-- All tables use IF NOT EXISTS for safe re-runs
-- =====================================================

-- =====================================================
-- 1. WATCHLIST AI SCORES
-- Per-stock AI intelligence scores (recalculated periodically)
-- =====================================================
CREATE TABLE IF NOT EXISTS watchlist_ai_scores (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  stock_symbol TEXT NOT NULL,
  ai_score DECIMAL(5,2) DEFAULT 0 CHECK (ai_score >= 0 AND ai_score <= 100),
  confidence_score DECIMAL(5,2) DEFAULT 0 CHECK (confidence_score >= 0 AND confidence_score <= 100),
  expected_upside DECIMAL(10,2) DEFAULT 0,
  risk_score DECIMAL(5,2) DEFAULT 0 CHECK (risk_score >= 0 AND risk_score <= 100),
  portfolio_fit_score DECIMAL(5,2) DEFAULT 0 CHECK (portfolio_fit_score >= 0 AND portfolio_fit_score <= 100),
  valuation_score DECIMAL(5,2) DEFAULT 0 CHECK (valuation_score >= 0 AND valuation_score <= 100),
  growth_score DECIMAL(5,2) DEFAULT 0 CHECK (growth_score >= 0 AND growth_score <= 100),
  momentum_score DECIMAL(5,2) DEFAULT 0 CHECK (momentum_score >= 0 AND momentum_score <= 100),
  sentiment_score DECIMAL(5,2) DEFAULT 0 CHECK (sentiment_score >= 0 AND sentiment_score <= 100),
  performance_score DECIMAL(5,2) DEFAULT 0 CHECK (performance_score >= 0 AND performance_score <= 100),
  recommendation TEXT DEFAULT 'HOLD' CHECK (recommendation IN ('BUY', 'HOLD', 'SELL', 'STRONG_BUY', 'AVOID')),
  recommendation_reason TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, stock_symbol, created_at)
);

-- =====================================================
-- 2. WATCHLIST PRICE HISTORY
-- Historical price snapshots for tracked stocks
-- =====================================================
CREATE TABLE IF NOT EXISTS watchlist_price_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_symbol TEXT NOT NULL,
  price DECIMAL(18,2) NOT NULL,
  change_percent DECIMAL(10,4) DEFAULT 0,
  volume BIGINT DEFAULT 0,
  high_52w DECIMAL(18,2),
  low_52w DECIMAL(18,2),
  market_cap DECIMAL(20,2),
  pe_ratio DECIMAL(10,2),
  captured_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wl_price_symbol ON watchlist_price_history(stock_symbol);
CREATE INDEX IF NOT EXISTS idx_wl_price_captured ON watchlist_price_history(captured_at);

-- =====================================================
-- 3. WATCHLIST ALERTS
-- AI-generated alerts for watchlist stocks
-- =====================================================
CREATE TABLE IF NOT EXISTS watchlist_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  stock_symbol TEXT NOT NULL,
  alert_type TEXT NOT NULL CHECK (alert_type IN ('price_target', 'momentum', 'earnings', 'breakout', 'valuation', 'risk', 'opportunity', 'diversification', 'custom')),
  alert_title TEXT NOT NULL,
  alert_message TEXT DEFAULT '',
  severity TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  is_read BOOLEAN DEFAULT false,
  is_dismissed BOOLEAN DEFAULT false,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wl_alerts_user ON watchlist_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_wl_alerts_read ON watchlist_alerts(is_read);
CREATE INDEX IF NOT EXISTS idx_wl_alerts_severity ON watchlist_alerts(severity);

-- =====================================================
-- 4. WATCHLIST RECOMMENDATIONS
-- Ranked AI recommendations for the user
-- =====================================================
CREATE TABLE IF NOT EXISTS watchlist_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  stock_symbol TEXT NOT NULL,
  reason TEXT NOT NULL,
  recommendation TEXT NOT NULL CHECK (recommendation IN ('BUY', 'HOLD', 'SELL', 'STRONG_BUY', 'AVOID')),
  confidence DECIMAL(5,2) DEFAULT 0,
  priority_rank INTEGER DEFAULT 0,
  expected_goal_impact DECIMAL(5,2) DEFAULT 0,
  expected_diversification_impact DECIMAL(5,2) DEFAULT 0,
  expected_risk_impact DECIMAL(5,2) DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wl_rec_user ON watchlist_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_wl_rec_rank ON watchlist_recommendations(priority_rank);

-- =====================================================
-- 5. WATCHLIST PORTFOLIO IMPACT
-- What-if simulation results
-- =====================================================
CREATE TABLE IF NOT EXISTS watchlist_portfolio_impact (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  stock_symbol TEXT NOT NULL,
  investment_amount DECIMAL(18,2) NOT NULL,
  new_diversification_score DECIMAL(5,2) DEFAULT 0,
  new_risk_score DECIMAL(5,2) DEFAULT 0,
  new_sector_exposure DECIMAL(5,2) DEFAULT 0,
  new_goal_probability DECIMAL(5,2) DEFAULT 0,
  expected_return DECIMAL(10,4) DEFAULT 0,
  sector_impact JSONB DEFAULT '{}',
  goal_impacts JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wl_impact_user ON watchlist_portfolio_impact(user_id);

-- =====================================================
-- 6. WATCHLIST ACTIVITY LOG
-- Track user actions on watchlist
-- =====================================================
CREATE TABLE IF NOT EXISTS watchlist_activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  stock_symbol TEXT NOT NULL,
  activity_type TEXT NOT NULL CHECK (activity_type IN ('added', 'removed', 'viewed', 'simulated', 'compared', 'alert_clicked', 'recommendation_viewed', 'price_checked')),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wl_activity_user ON watchlist_activity_log(user_id);
CREATE INDEX IF NOT EXISTS idx_wl_activity_type ON watchlist_activity_log(activity_type);

-- =====================================================
-- 7. WATCHLIST COMPARISONS
-- Stock-to-stock comparison results
-- =====================================================
CREATE TABLE IF NOT EXISTS watchlist_comparisons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  stock_a TEXT NOT NULL,
  stock_b TEXT NOT NULL,
  winner TEXT NOT NULL,
  comparison_result JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 8. WATCHLIST AI HISTORY
-- Historical AI score snapshots
-- =====================================================
CREATE TABLE IF NOT EXISTS watchlist_ai_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  stock_symbol TEXT NOT NULL,
  ai_score DECIMAL(5,2) DEFAULT 0,
  confidence_score DECIMAL(5,2) DEFAULT 0,
  portfolio_fit_score DECIMAL(5,2) DEFAULT 0,
  recommendation TEXT DEFAULT 'HOLD',
  captured_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wl_hist_user ON watchlist_ai_history(user_id);
CREATE INDEX IF NOT EXISTS idx_wl_hist_symbol ON watchlist_ai_history(stock_symbol);
CREATE INDEX IF NOT EXISTS idx_wl_hist_captured ON watchlist_ai_history(captured_at);

-- =====================================================
-- 9. WATCHLIST GOAL IMPACTS
-- Per-goal impact analysis for each stock
-- =====================================================
CREATE TABLE IF NOT EXISTS watchlist_goal_impacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  stock_symbol TEXT NOT NULL,
  goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
  goal_name TEXT NOT NULL,
  impact_score DECIMAL(5,2) DEFAULT 0,
  impact_reason TEXT DEFAULT '',
  impact_type TEXT DEFAULT 'positive' CHECK (impact_type IN ('positive', 'negative', 'neutral')),
  contribution_amount DECIMAL(18,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wl_goal_impact_user ON watchlist_goal_impacts(user_id);

-- =====================================================
-- 10. WATCHLIST ALTERNATIVES
-- AI-suggested better alternatives
-- =====================================================
CREATE TABLE IF NOT EXISTS watchlist_alternatives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  original_symbol TEXT NOT NULL,
  alternative_symbol TEXT NOT NULL,
  reason TEXT DEFAULT '',
  diversification_improvement DECIMAL(5,2) DEFAULT 0,
  goal_contribution_improvement DECIMAL(5,2) DEFAULT 0,
  risk_reduction DECIMAL(5,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 11. WATCHLIST USER ACTIONS
-- Track decisions taken on recommendations
-- =====================================================
CREATE TABLE IF NOT EXISTS watchlist_user_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  stock_symbol TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('invested', 'added_to_portfolio', 'dismissed', 'shared', 'set_alert', 'compared', 'saved_for_later')),
  amount DECIMAL(18,2),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- INDEXES
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_wl_items_user_symbol ON watchlist_items(user_id, symbol);

-- =====================================================
-- TRIGGER: Auto-log when watchlist item is added
-- =====================================================
CREATE OR REPLACE FUNCTION log_watchlist_added()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO watchlist_activity_log (user_id, stock_symbol, activity_type, metadata)
  VALUES (NEW.user_id, NEW.symbol, 'added', jsonb_build_object('company_name', NEW.company_name));
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trigger_watchlist_added
  AFTER INSERT ON watchlist_items
  FOR EACH ROW EXECUTE FUNCTION log_watchlist_added();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================
ALTER TABLE watchlist_ai_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_portfolio_impact ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_comparisons ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_ai_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_goal_impacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_alternatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_user_actions ENABLE ROW LEVEL SECURITY;

CREATE POLICY user_isolation ON watchlist_ai_scores FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON watchlist_alerts FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON watchlist_recommendations FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON watchlist_portfolio_impact FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON watchlist_activity_log FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON watchlist_comparisons FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON watchlist_ai_history FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON watchlist_goal_impacts FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON watchlist_alternatives FOR ALL USING (auth.uid() = user_id);
CREATE POLICY user_isolation ON watchlist_user_actions FOR ALL USING (auth.uid() = user_id);
