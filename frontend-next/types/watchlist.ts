// =====================================================
// WATCHLIST 2.0 — TYPES
// =====================================================

export interface WatchlistItem {
  id: string;
  symbol: string;
  company_name: string;
  added_at: string;
  ai_score: number | null;
  portfolio_fit_score: number | null;
  recommendation: string | null;
  current_price: number | null;
  change_percent: number | null;
  risk_score: number | null;
  confidence: number | null;
}

export interface WatchlistAIScore {
  symbol: string;
  company_name: string;
  current_price: number;
  change_percent: number;
  ai_score: number;
  confidence_score: number;
  portfolio_fit_score: number;
  expected_upside: number;
  risk_score: number;
  valuation_score: number;
  growth_score: number;
  momentum_score: number;
  sentiment_score: number;
  recommendation: string;
  recommendation_reason: string;
  why_this_stock: string[];
  why_not_reasons: string[];
  buy_zone_low: number;
  buy_zone_high: number;
  fair_value: number;
  risk_reward_ratio: number;
  support: number;
  resistance: number;
  performance_score: number;
  sector: string;
  industry: string;
  market_cap: number;
  pe_ratio: number;
}

export interface PortfolioImpactResult {
  investment_amount: number;
  current_diversification: number;
  new_diversification: number;
  current_risk: number;
  new_risk: number;
  current_goal_probability: number;
  new_goal_probability: number;
  current_sector_exposure: number;
  new_sector_exposure: number;
  current_return: number;
  new_return: number;
  goal_impacts: GoalImpact[];
}

export interface GoalImpact {
  goal_name: string;
  goal_id: string;
  impact: number;
  impact_type: string;
  reason: string;
  contribution_amount: number;
  delta: number;
}

export interface WatchlistAlert {
  symbol: string;
  alert_type: string;
  title: string;
  message: string;
  severity: string;
}

export interface WatchlistOpportunity {
  rank: number;
  symbol: string;
  company_name: string;
  ai_score: number;
  portfolio_fit: number;
  expected_upside: number;
  confidence: number;
  recommendation: string;
  goal_impact: string;
  why_recommended: string[];
}

export interface StockComparison {
  stock_a: string;
  stock_b: string;
  winner: string;
  valuation_winner: string;
  growth_winner: string;
  momentum_winner: string;
  risk_winner: string;
  sentiment_winner: string;
  portfolio_fit_winner: string;
  overall_reason: string;
}

export interface WatchlistAlternative {
  symbol: string;
  company_name: string;
  current_fit: number;
  alternative_fit: number;
  diversification_improvement: number;
  goal_contribution_improvement: number;
  risk_reduction: number;
  reason: string;
}

export interface WatchlistHealth {
  health_score: number;
  total_stocks: number;
  buy_opportunities: number;
  high_risk_stocks: number;
  avg_ai_score: number;
  avg_portfolio_fit: number;
  avg_risk_score: number;
  breakdown: {
    ai_score_contribution: number;
    fit_contribution: number;
    risk_contribution: number;
  };
}
