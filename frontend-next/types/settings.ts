export interface UserPreferences {
  theme: "dark" | "light" | "system";
  language: "english" | "hindi" | "gujarati";
  default_dashboard: "dashboard" | "portfolio" | "recommendations" | "market-intelligence";
  chart_preference: "candlestick" | "line" | "area";
  currency: "inr" | "usd" | "eur";
  number_format: "indian" | "international";
}

export interface NotificationSettings {
  price_alerts: boolean;
  ai_recommendations: boolean;
  risk_warnings: boolean;
  email_digest: boolean;
  email_digest_frequency: "daily" | "weekly" | "monthly";
}

export interface SecuritySettings {
  two_factor_enabled: boolean;
  last_login: string | null;
  email_verified: boolean;
  risk_score: string;
  trusted_devices_count: number;
  created_at?: string;
}

export interface PortfolioPreferences {
  risk_appetite: "conservative" | "moderate" | "aggressive";
  investment_horizon: "short_term" | "medium_term" | "long_term" | "<1 year" | "1-3 years" | "3-5 years" | "5+ years";
  target_return: number;
  preferred_sectors: string[];
  preferred_market: "india" | "us" | "global" | "both";
}

export interface ProfileSettings {
  id: string;
  email: string;
  full_name: string;
  phone_number: string;
  country: string;
  timezone: string;
  avatar_url: string;
  subscription_tier: string;
  risk_profile: string;
  onboarding_completed: boolean;
  created_at: string;
}

export interface AllSettingsResponse {
  preferences: UserPreferences | Record<string, never>;
  notifications: NotificationSettings | Record<string, never>;
  security: SecuritySettings | Record<string, never>;
  portfolio_preferences: PortfolioPreferences | Record<string, never>;
  profile: ProfileSettings | Record<string, never>;
}

export interface SessionInfo {
  id: string;
  user_agent: string;
  created_at: string;
  last_active: string;
}
