export interface PortfolioAnalysis {
  health_score: number;
  risk_exposure: number;
  diversification_score: number;
  ai_suggestions: string[];
}

export interface Holding {
  id: string;
  portfolio_id: string;
  symbol: string;
  company_name?: string;
  quantity: number;
  avg_price: number;
  purchase_date?: string;
  sector: string;
  notes: string;
  created_at: string;
}

export interface UploadedFile {
  id: string;
  user_id: string;
  filename: string;
  file_type: string;
  file_size: number;
  status: string;
  holdings_count: number;
  created_at: string;
}

export interface ScoreBreakdownItem {
  value: number;
  weight: number;
  score?: number;
  contribution: number;
}

export interface PortfolioAnalysisResult {
  risk_score: number | null;
  risk_breakdown?: Record<string, ScoreBreakdownItem>;
  trust_score: number | null;
  trust_breakdown?: Record<string, ScoreBreakdownItem>;
  health_score: number | null;
  crash_probability?: number | null;
  crash_risk?: number | null;
  diversification_score: number | null;
  total_value: number;
  total_invested: number;
  total_pnl: number;
  top_holding: string;
  sector_exposure: Record<string, number>;
  sector_allocation?: Record<string, number>;
  market_cap_allocation?: Record<string, number>;
  portfolio_beta?: number | null;
  portfolio_volatility?: number | null;
  sharpe_ratio?: number | null;
  expected_return?: number | null;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  top_risks?: Array<{ name: string; score: number; detail: string }>;
  top_strengths?: Array<{ name: string; score: number; detail: string }>;
  ai_confidence: number;
  status: string;
  holdings_analyzed: number;
  holdings_data?: Array<{
    symbol: string;
    weight: number;
    current_price: number;
    avg_price: number;
    quantity: number;
    value: number;
    invested: number;
    pnl: number;
    sector: string;
    beta: number;
    roe: number;
    debt_to_equity: number;
    pe_ratio: number;
    market_cap: number;
    revenue_growth: number;
    profit_growth: number;
    operating_margin: number;
    fifty_two_high: number;
    fifty_two_low: number;
    institutional_ownership: number;
  }>;
}

export interface PortfolioData {
  portfolio: {
    id: number;
    user_id: number;
    total_value: number;
    created_at: string;
  };
  holdings: Holding[];
  uploaded_files: UploadedFile[];
  analysis: PortfolioAnalysisResult | null;
}

export interface UploadResponse {
  success: boolean;
  data?: {
    portfolio: {
      success: boolean;
      portfolio_id: number;
      holdings: Holding[];
      count: number;
    };
    analysis: PortfolioAnalysisResult;
  };
  errors?: string[];
}

export interface ManualHoldingInput {
  symbol: string;
  company_name?: string;
  quantity: number;
  avg_price: number;
  purchase_date?: string;
  sector: string;
  notes: string;
}
