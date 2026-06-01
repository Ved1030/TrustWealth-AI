-- TrustWealth AI Supabase Schema
-- Run this in Supabase SQL Editor to set up all tables
--
-- ALSO NEEDED: Create a public Storage bucket named "avatars" for profile pictures:
-- 1. Go to Supabase Dashboard → Storage
-- 2. Create bucket "avatars" with public access
-- 3. Add RLS policy: INSERT/UPDATE for authenticated users, SELECT for anyone

-- Profiles (extends Supabase Auth users)
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT DEFAULT '',
  phone_number TEXT DEFAULT '',
  country TEXT DEFAULT '',
  timezone TEXT DEFAULT '',
  subscription_tier TEXT DEFAULT 'free',
  risk_profile TEXT DEFAULT 'moderate',
  investment_experience TEXT DEFAULT 'beginner',
  onboarding_completed BOOLEAN DEFAULT false,
  avatar_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Portfolios
CREATE TABLE IF NOT EXISTS portfolios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT DEFAULT 'My Portfolio',
  total_value DECIMAL(18,2) DEFAULT 0,
  total_invested DECIMAL(18,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Holdings
CREATE TABLE IF NOT EXISTS holdings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  symbol TEXT NOT NULL,
  company_name TEXT DEFAULT '',
  quantity DECIMAL(18,4) NOT NULL,
  avg_price DECIMAL(18,4) NOT NULL,
  purchase_date DATE,
  sector TEXT DEFAULT 'Other',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Goals
CREATE TABLE IF NOT EXISTS goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  goal_type TEXT DEFAULT 'custom',
  target_amount DECIMAL(18,2) NOT NULL,
  current_amount DECIMAL(18,2) DEFAULT 0,
  current_savings DECIMAL(18,2) DEFAULT 0,
  monthly_contribution DECIMAL(18,2) DEFAULT 0,
  category TEXT DEFAULT 'Other',
  priority TEXT DEFAULT 'important',
  risk_profile TEXT DEFAULT 'moderate',
  target_date DATE,
  status TEXT DEFAULT 'active',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Goal Profiles
CREATE TABLE IF NOT EXISTS goal_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  age INTEGER DEFAULT 30,
  monthly_salary DECIMAL(18,2) DEFAULT 0,
  other_income DECIMAL(18,2) DEFAULT 0,
  monthly_expenses DECIMAL(18,2) DEFAULT 0,
  emergency_fund DECIMAL(18,2) DEFAULT 0,
  dependents INTEGER DEFAULT 0,
  loan_amount DECIMAL(18,2) DEFAULT 0,
  investment_experience TEXT DEFAULT 'beginner',
  risk_profile TEXT DEFAULT 'moderate',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Goal Projections
CREATE TABLE IF NOT EXISTS goal_projections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  projection_year INTEGER NOT NULL,
  optimistic DECIMAL(18,2) DEFAULT 0,
  realistic DECIMAL(18,2) DEFAULT 0,
  pessimistic DECIMAL(18,2) DEFAULT 0,
  required_value DECIMAL(18,2) DEFAULT 0,
  inflation_adjusted DECIMAL(18,2) DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Goal Recommendations
CREATE TABLE IF NOT EXISTS goal_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  goal_id UUID NOT NULL REFERENCES goals(id) ON DELETE CASCADE,
  recommendation_type TEXT NOT NULL DEFAULT 'general',
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  priority TEXT DEFAULT 'medium',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Goal Insights
CREATE TABLE IF NOT EXISTS goal_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  goal_id UUID REFERENCES goals(id) ON DELETE CASCADE,
  category TEXT DEFAULT 'general',
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  severity TEXT DEFAULT 'info',
  data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Watchlist Items
CREATE TABLE IF NOT EXISTS watchlist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  symbol TEXT NOT NULL,
  company_name TEXT DEFAULT '',
  added_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, symbol)
);

-- AI Conversations
CREATE TABLE IF NOT EXISTS ai_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User Settings
CREATE TABLE IF NOT EXISTS user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  theme TEXT DEFAULT 'dark',
  language TEXT DEFAULT 'english',
  default_dashboard TEXT DEFAULT 'dashboard',
  chart_preference TEXT DEFAULT 'candlestick',
  currency TEXT DEFAULT 'inr',
  number_format TEXT DEFAULT 'indian',
  notifications_enabled BOOLEAN DEFAULT true,
  email_alerts BOOLEAN DEFAULT true,
  preferences JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Notification Settings
CREATE TABLE IF NOT EXISTS notification_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  price_alerts BOOLEAN DEFAULT true,
  ai_recommendations BOOLEAN DEFAULT true,
  risk_warnings BOOLEAN DEFAULT true,
  email_digest BOOLEAN DEFAULT false,
  email_digest_frequency TEXT DEFAULT 'daily',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Security Settings
CREATE TABLE IF NOT EXISTS security_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  two_factor_enabled BOOLEAN DEFAULT false,
  last_login TIMESTAMPTZ,
  email_verified BOOLEAN DEFAULT false,
  risk_score TEXT DEFAULT 'low',
  trusted_devices_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Portfolio Preferences
CREATE TABLE IF NOT EXISTS portfolio_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  risk_appetite TEXT DEFAULT 'moderate',
  investment_horizon TEXT DEFAULT 'medium_term',
  target_return NUMERIC(5,2) DEFAULT 12.00,
  preferred_sectors TEXT[] DEFAULT '{}',
  preferred_market TEXT DEFAULT 'global',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Uploaded Files
CREATE TABLE IF NOT EXISTS uploaded_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  file_type TEXT DEFAULT 'csv',
  file_size INTEGER DEFAULT 0,
  status TEXT DEFAULT 'processed',
  holdings_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Migration: Add new analytic columns to existing risk_reports table
ALTER TABLE risk_reports ADD COLUMN IF NOT EXISTS portfolio_beta DECIMAL(10,2) DEFAULT 0;
ALTER TABLE risk_reports ADD COLUMN IF NOT EXISTS portfolio_volatility DECIMAL(10,2) DEFAULT 0;
ALTER TABLE risk_reports ADD COLUMN IF NOT EXISTS sharpe_ratio DECIMAL(10,2) DEFAULT 0;
ALTER TABLE risk_reports ADD COLUMN IF NOT EXISTS crash_risk DECIMAL(10,2) DEFAULT 0;
ALTER TABLE risk_reports ADD COLUMN IF NOT EXISTS expected_return DECIMAL(10,2) DEFAULT 0;
ALTER TABLE risk_reports ADD COLUMN IF NOT EXISTS sector_allocation JSONB DEFAULT '{}';
ALTER TABLE risk_reports ADD COLUMN IF NOT EXISTS market_cap_allocation JSONB DEFAULT '{}';
ALTER TABLE risk_reports ADD COLUMN IF NOT EXISTS top_risks JSONB DEFAULT '[]';
ALTER TABLE risk_reports ADD COLUMN IF NOT EXISTS top_strengths JSONB DEFAULT '[]';
ALTER TABLE risk_reports ADD COLUMN IF NOT EXISTS holdings_data JSONB DEFAULT '[]';
ALTER TABLE risk_reports ADD COLUMN IF NOT EXISTS risk_breakdown JSONB DEFAULT '{}';
ALTER TABLE risk_reports ADD COLUMN IF NOT EXISTS trust_breakdown JSONB DEFAULT '{}';

-- Migration: Add new analytic columns to existing trust_reports table
ALTER TABLE trust_reports ADD COLUMN IF NOT EXISTS portfolio_beta DECIMAL(10,2) DEFAULT 0;
ALTER TABLE trust_reports ADD COLUMN IF NOT EXISTS portfolio_volatility DECIMAL(10,2) DEFAULT 0;
ALTER TABLE trust_reports ADD COLUMN IF NOT EXISTS sharpe_ratio DECIMAL(10,2) DEFAULT 0;
ALTER TABLE trust_reports ADD COLUMN IF NOT EXISTS crash_risk DECIMAL(10,2) DEFAULT 0;
ALTER TABLE trust_reports ADD COLUMN IF NOT EXISTS sector_allocation JSONB DEFAULT '{}';
ALTER TABLE trust_reports ADD COLUMN IF NOT EXISTS holdings_data JSONB DEFAULT '[]';

-- Risk Reports
CREATE TABLE IF NOT EXISTS risk_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  risk_score DECIMAL(10,2) DEFAULT 0,
  health_score DECIMAL(10,2) DEFAULT 0,
  crash_probability DECIMAL(10,2) DEFAULT 0,
  diversification_score DECIMAL(10,2) DEFAULT 0,
  total_value DECIMAL(18,2) DEFAULT 0,
  total_invested DECIMAL(18,2) DEFAULT 0,
  total_pnl DECIMAL(18,2) DEFAULT 0,
  top_holding TEXT DEFAULT '',
  sector_exposure JSONB DEFAULT '{}',
  strengths JSONB DEFAULT '[]',
  weaknesses JSONB DEFAULT '[]',
  recommendations JSONB DEFAULT '[]',
  ai_confidence DECIMAL(10,2) DEFAULT 0,
  holdings_analyzed INTEGER DEFAULT 0,
  status TEXT DEFAULT 'completed',
  portfolio_beta DECIMAL(10,2) DEFAULT 0,
  portfolio_volatility DECIMAL(10,2) DEFAULT 0,
  sharpe_ratio DECIMAL(10,2) DEFAULT 0,
  crash_risk DECIMAL(10,2) DEFAULT 0,
  expected_return DECIMAL(10,2) DEFAULT 0,
  sector_allocation JSONB DEFAULT '{}',
  market_cap_allocation JSONB DEFAULT '{}',
  top_risks JSONB DEFAULT '[]',
  top_strengths JSONB DEFAULT '[]',
  holdings_data JSONB DEFAULT '[]',
  risk_breakdown JSONB DEFAULT '{}',
  trust_breakdown JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Trust Reports
CREATE TABLE IF NOT EXISTS trust_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  portfolio_id UUID NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  trust_score DECIMAL(10,2) DEFAULT 0,
  risk_score DECIMAL(10,2) DEFAULT 0,
  diversification_score DECIMAL(10,2) DEFAULT 0,
  health_score DECIMAL(10,2) DEFAULT 0,
  total_value DECIMAL(18,2) DEFAULT 0,
  total_invested DECIMAL(18,2) DEFAULT 0,
  crash_probability DECIMAL(10,2) DEFAULT 0,
  status TEXT DEFAULT 'completed',
  portfolio_beta DECIMAL(10,2) DEFAULT 0,
  portfolio_volatility DECIMAL(10,2) DEFAULT 0,
  sharpe_ratio DECIMAL(10,2) DEFAULT 0,
  crash_risk DECIMAL(10,2) DEFAULT 0,
  sector_allocation JSONB DEFAULT '{}',
  holdings_data JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_holdings_portfolio ON holdings(portfolio_id);
CREATE INDEX IF NOT EXISTS idx_holdings_user ON holdings(user_id);
CREATE INDEX IF NOT EXISTS idx_goals_user ON goals(user_id);
CREATE INDEX IF NOT EXISTS idx_goal_profiles_user ON goal_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_goal_projections_goal ON goal_projections(goal_id);
CREATE INDEX IF NOT EXISTS idx_goal_projections_year ON goal_projections(projection_year);
CREATE INDEX IF NOT EXISTS idx_goal_recommendations_goal ON goal_recommendations(goal_id);
CREATE INDEX IF NOT EXISTS idx_goal_insights_user ON goal_insights(user_id);
CREATE INDEX IF NOT EXISTS idx_goal_insights_goal ON goal_insights(goal_id);
CREATE INDEX IF NOT EXISTS idx_goal_insights_category ON goal_insights(category);
CREATE INDEX IF NOT EXISTS idx_goal_insights_severity ON goal_insights(severity);
CREATE INDEX IF NOT EXISTS idx_watchlist_user ON watchlist_items(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_user ON ai_conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_created ON ai_conversations(created_at);
CREATE INDEX IF NOT EXISTS idx_portfolios_user ON portfolios(user_id);
CREATE INDEX IF NOT EXISTS idx_portfolios_created ON portfolios(created_at);
CREATE INDEX IF NOT EXISTS idx_risk_reports_portfolio ON risk_reports(portfolio_id);
CREATE INDEX IF NOT EXISTS idx_trust_reports_portfolio ON trust_reports(portfolio_id);

-- Auto-update updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_portfolios_updated_at
  BEFORE UPDATE ON portfolios
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_holdings_updated_at
  BEFORE UPDATE ON holdings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_goals_updated_at
  BEFORE UPDATE ON goals
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_settings_updated_at
  BEFORE UPDATE ON user_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notification_settings_updated_at
  BEFORE UPDATE ON notification_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_security_settings_updated_at
  BEFORE UPDATE ON security_settings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_portfolio_preferences_updated_at
  BEFORE UPDATE ON portfolio_preferences
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_goal_profiles_updated_at
  BEFORE UPDATE ON goal_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_goal_insights_updated_at
  BEFORE UPDATE ON goal_insights
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_goal_recommendations_updated_at
  BEFORE UPDATE ON goal_recommendations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolios ENABLE ROW LEVEL SECURITY;
ALTER TABLE holdings ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE trust_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_projections ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE goal_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE watchlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE portfolio_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE uploaded_files ENABLE ROW LEVEL SECURITY;

-- User isolation policies: each user can only see their own data
CREATE POLICY user_isolation ON portfolios
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON holdings
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON risk_reports
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON trust_reports
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON goals
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON goal_profiles
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON goal_projections
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON goal_recommendations
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON goal_insights
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON watchlist_items
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON ai_conversations
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON user_settings
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON notification_settings
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON security_settings
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON portfolio_preferences
  FOR ALL USING (auth.uid() = user_id);

CREATE POLICY user_isolation ON uploaded_files
  FOR ALL USING (auth.uid() = user_id);

-- Profiles policy: users can see all profiles (for lookups) but only update their own
CREATE POLICY profile_select ON profiles
  FOR SELECT USING (true);

CREATE POLICY profile_update ON profiles
  FOR UPDATE USING (auth.uid() = id);
