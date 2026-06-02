export interface MarketIndex {
  symbol: string;
  price: number;
  change: number;
  change_percent: number;
  intraday: number[];
  momentum: string;
  volatility: string;
}

export interface MarketBreadth {
  advances: number;
  declines: number;
  total: number;
  ratio: number;
  advance_percent: number;
  decline_percent: number;
}

export interface MarketOverview {
  indices: MarketIndex[];
  breadth: MarketBreadth;
  market_mood: string;
  ai_summary: string;
}

export interface SectorData {
  sector: string;
  change: number;
  avg_price: number;
  strength: number;
  inflow: number;
  momentum: number;
  stocks_count: number;
}

export interface SectorRotation {
  sectors: SectorData[];
  strongest: string[];
  weakest: string[];
  rotation_strength: number;
  ai_insight: string;
}

export interface InstitutionalFlow {
  fii_net: number;
  dii_net: number;
  net_institutional: number;
  preferred_sectors: string[];
  exiting_sectors: string[];
  accumulation_strength: number;
  institutional_sentiment: string;
  sector_inflows: Record<string, number>[];
}

export interface BreakoutItem {
  symbol: string;
  sector: string;
  category: string;
  change_percent: number;
  confidence: number;
  breakout_strength: number;
  risk_level: string;
  volume_ratio: number;
}

export interface BreakoutData {
  breakouts: BreakoutItem[];
  counts: Record<string, number>;
}

export interface RegimeData {
  regime: string;
  confidence: number;
  vix: number;
  nifty_change: number;
  breadth_ratio: number;
  transition_probability: {
    to_bull: number;
    to_bear: number;
    to_sideways: number;
  };
}

export interface DerivativesData {
  put_call_ratio: number;
  max_pain: number;
  call_buildup: number;
  put_buildup: number;
  oi_shift: string;
  institutional_positioning: string;
  volatility_expectation: string;
  gamma_zones: { strike: number; gamma: number }[];
}

export interface AnomalyItem {
  symbol: string;
  sector: string;
  type: string;
  severity: string;
  confidence: number;
  z_score: number;
  change_percent: number;
}

export interface AnomalyData {
  anomalies: AnomalyItem[];
  total_detected: number;
}

export interface SectorVolatility {
  sector: string;
  realized_volatility: number;
  implied_volatility: number;
}

export interface VolatilityData {
  india_vix: number;
  vix_change: number;
  sector_volatility: SectorVolatility[];
  realized_volatility: number;
  implied_volatility: number;
  forecast: string;
  risk_alerts: { sector: string; alert: string }[];
}

export interface PreMarketData {
  gap_up_probability: number;
  gap_down_probability: number;
  overnight_global_impact: string;
  overnight_impact_score: number;
  futures_sentiment: string;
  nifty_futures_change: number;
  prediction: string;
  key_levels: {
    support_1: number;
    support_2: number;
    resistance_1: number;
    resistance_2: number;
  };
}

export interface DailyBrief {
  market_mood: string;
  market_mood_detail: string;
  strongest_sectors: string[];
  weakest_sectors: string[];
  biggest_risks: string[];
  opportunities: string[];
  institutional_activity: string;
  key_macro_events: string[];
  brief_summary: string;
}

export interface GlobalMarketItem {
  name: string;
  symbol: string;
  price: number;
  change: number;
  change_percent: number;
}

export interface GlobalMarketData {
  markets: Record<string, GlobalMarketItem[]>;
  correlation_insight: string;
  overnight_impact: number;
}

export interface NewsItem {
  title: string;
  category: string;
  ai_score: number;
  sentiment: string;
  impact: string;
  affected_sectors: string[];
  ai_interpretation: string;
  timestamp: string;
}

export interface NewsData {
  news: NewsItem[];
  categories: string[];
}

export interface CalendarEvent {
  date: string;
  event: string;
  category: string;
  impact: string;
  volatility_expectation: string;
  affected_sectors: string[];
  ai_prediction: string;
}

export interface HeatmapStock {
  symbol: string;
  sector: string;
  price: number;
  change_percent: number;
  market_cap: number;
  volume: number;
}

export interface HeatmapData {
  stocks: HeatmapStock[];
  sectors: SectorData[];
  avg_change: number;
  top_gainers: HeatmapStock[];
  top_losers: HeatmapStock[];
  volume_leaders: HeatmapStock[];
}

export interface MarketIntelligence {
  overview: MarketOverview | null;
  sectors: SectorRotation | null;
  institutional: InstitutionalFlow | null;
  breakouts: BreakoutData | null;
  regime: RegimeData | null;
  options: DerivativesData | null;
  anomalies: AnomalyData | null;
  volatility: VolatilityData | null;
  premarket: PreMarketData | null;
  brief: DailyBrief | null;
  global: GlobalMarketData | null;
  news: NewsData | null;
  calendar: CalendarEvent[] | null;
  heatmap: HeatmapData | null;
}
