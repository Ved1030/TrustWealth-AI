// =====================================================
// AI DOCTOR — TYPES
// Matches the PortfolioIntelligenceEngine API
// =====================================================

// ── Scores ──
export interface DoctorScores {
  health_score: number;
  risk_score: number;
  diversification_score: number;
  crash_survival_score: number;
  goal_readiness_score: number;
  financial_freedom_score: number;
}

// ── Portfolio Summary ──
export interface DoctorPortfolioSummary {
  total_value: number;
  total_invested: number;
  total_pnl: number;
  return_percentage: number;
  holdings_count: number;
}

// ── Goal Summary ──
export interface DoctorGoalSummary {
  goal_count: number;
  success_probability: number;
  monthly_sip_gap: number;
  funding_ratio: number;
}

// ── Risk Summary ──
export interface DoctorRiskSummary {
  risk_score: number;
  crash_risk: number;
  concentration_risk: number;
  emergency_fund_score: number;
}

// ── Wealth Summary ──
export interface DoctorWealthSummary {
  financial_freedom_score: number;
  wealth_growth_score: number;
  retirement_readiness_score: number;
}

// ── Confidence ──
export interface DoctorConfidence {
  ai_confidence: number;
  data_completeness: number;
  calculation_confidence: number;
}

// ── Action Center ──
export interface DoctorActionItem {
  action: string;
  detail: string;
  impact: string;
}

export interface DoctorActionCenter {
  priority_actions: DoctorActionItem[];
  quick_wins: string[];
  long_term_improvements: string[];
  risk_warnings: string[];
}

// ── Financial Snapshot ──
export interface DoctorSnapshot {
  user_profile: {
    age: number | null;
    monthly_income: number;
    monthly_expenses: number;
    emergency_fund: number;
    dependents: number;
    loan_amount: number;
    risk_profile: string;
  };
  portfolio_summary: {
    total_value: number;
    total_invested: number;
    total_pnl: number;
    return_percentage: number;
    holdings_count: number;
    net_worth: number;
  };
  risk_metrics: {
    risk_score: number;
    diversification_score: number;
    crash_risk: number;
    concentration_risk: number;
    stress_test_resilience: number;
    volatility: number | null;
    beta: number | null;
    sharpe_ratio: number | null;
    max_drawdown: number | null;
  };
  diversification_details: {
    sector_count: number;
    top_sector_concentration: number;
    top_holding_weight: number;
    hhi_index: number;
    effective_holdings: number;
    asset_allocation_quality: number;
  };
  goal_summary: {
    goal_count: number;
    total_target: number;
    total_current: number;
    success_probability: number;
    funding_ratio: number;
    monthly_sip_gap: number;
    achievement_timeline_years: number;
    priority_score: number;
    alerts_count: number;
  };
  retirement: {
    readiness_score: number;
    corpus_needed: number;
    corpus_projected: number;
  };
  emergency_fund: {
    score: number;
    months_coverage: number;
  };
  cash_flow: {
    savings_rate: number;
    debt_burden_score: number;
    cash_flow_health: number;
    investment_surplus: number;
    sip_to_income_ratio: number;
  };
  wealth_metrics: {
    financial_freedom_score: number;
    wealth_growth_score: number;
    wealth_acceleration_score: number;
    portfolio_health_score: number;
    portfolio_stability_score: number;
    portfolio_dependency_score: number;
    net_worth_growth_rate: number | null;
  };
  efficiency: {
    tax_efficiency_score: number;
    inflation_readiness: number;
  };
  confidence: DoctorConfidence;
  data_sources: string[];
}

// ── Doctor Context (main dashboard data) ──
export interface DoctorContext {
  success: boolean;
  scores: DoctorScores;
  grade: string;
  portfolio_summary: DoctorPortfolioSummary;
  goal_summary: DoctorGoalSummary;
  risk_summary: DoctorRiskSummary;
  wealth_summary: DoctorWealthSummary;
  confidence: DoctorConfidence;
  action_center: DoctorActionCenter;
  snapshot: DoctorSnapshot;
  specialists: string[];
}

// ── Chat Response ──
export interface DoctorChatResponse {
  success: boolean;
  user_id: string;
  specialist: string;
  specialist_label: string;
  text: string;
  ui: {
    specialist: string;
    summary: string;
    key_findings: string[];
    risks: string[];
    recommended_actions: DoctorActionItem[];
    expected_impact: string;
    confidence_score: number;
    data_sources_used: string[];
    action_center: DoctorActionCenter;

    // Decision-making fields
    direct_answer?: string;
    decision_type?: string;
    decision_reason?: string;
    what_would_change?: string;
    what_would_change_probability?: number;
  };
  snapshot: DoctorSnapshot;
  verification: {
    verified: boolean;
    available_sources: number;
  };
  insufficient_data: boolean;
  error?: string;
}

// ── Specialist ──
export interface DoctorSpecialist {
  id: string;
  name: string;
  description: string;
}

// ── Chat Message (for UI) ──
export interface DoctorChatMessage {
  role: "user" | "assistant";
  content: string;
  specialist?: string;
  ui?: DoctorChatResponse["ui"];
  timestamp?: string;
}

// Deprecated types kept for backward compatibility
export type DoctorReport = DoctorContext;
export type DoctorQuickHealth = {
  health_score: number;
  risk_score: number;
  diversification_score: number;
  grade: string;
  holdings_count?: number;
};
