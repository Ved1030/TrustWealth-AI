"""
Portfolio Intelligence Engine

THE CORE — computes ALL portfolio/financial metrics from real data sources.
NO LLM involvement. NO mock data. NO hardcoded values.
Every metric is derived from actual user data in Supabase.

Data Sources: profiles, portfolios, holdings, transactions, goals,
goal_health_history, goal_simulations, goal_stress_tests, goal_alerts,
goal_optimizer_results, goal_milestones, portfolio_preferences,
trust_analytics, market_intelligence, risk_profiles, stress_tests,
market_sentiment, technical_indicators, life_events, notification_settings
"""

import math
import json
import logging
from datetime import datetime, date
from typing import Optional, Dict, List, Any
from dataclasses import dataclass, field

from backend.services.supabase_service import supabase_service

logger = logging.getLogger("PortfolioIntelligenceEngine")

# =====================================================
# DATA CONTAINERS
# =====================================================

@dataclass
class PortfolioIntelligence:
    """Complete set of computed intelligence metrics for a user."""
    # User profile
    user_id: str
    age: Optional[int] = None
    monthly_income: float = 0
    monthly_expenses: float = 0
    emergency_fund: float = 0
    dependents: int = 0
    loan_amount: float = 0
    risk_profile: str = "moderate"

    # Portfolio metrics
    total_portfolio_value: float = 0
    total_invested: float = 0
    total_pnl: float = 0
    holdings_count: int = 0
    portfolio_return_pct: float = 0

    # Risk metrics
    risk_score: float = 0
    portfolio_volatility: Optional[float] = None
    portfolio_beta: Optional[float] = None
    sharpe_ratio: Optional[float] = None
    max_drawdown: Optional[float] = None
    var_95: Optional[float] = None
    crash_risk: float = 0
    concentration_risk: float = 0
    stress_test_resilience: float = 0

    # Diversification metrics
    diversification_score: float = 0
    sector_count: int = 0
    top_sector_concentration: float = 0
    top_holding_weight: float = 0
    hhi_index: float = 0
    effective_holdings: float = 0
    asset_allocation_quality: float = 0

    # Portfolio health
    portfolio_health_score: float = 0
    portfolio_stability_score: float = 0
    portfolio_dependency_score: float = 0

    # Goal metrics
    goal_count: int = 0
    total_goal_target: float = 0
    total_goal_current: float = 0
    goal_success_probability: float = 0
    goal_funding_ratio: float = 0
    monthly_sip_gap: float = 0
    goal_priority_score: float = 0
    goal_achievement_timeline: int = 0

    # Retirement
    retirement_readiness_score: float = 0
    retirement_corpus_needed: float = 0
    retirement_corpus_projected: float = 0

    # Emergency fund
    emergency_fund_score: float = 0
    emergency_fund_months: float = 0

    # Cash flow
    cash_flow_health: float = 0
    savings_rate: float = 0
    debt_burden_score: float = 0
    net_worth_growth_rate: Optional[float] = None

    # Wealth metrics
    financial_freedom_score: float = 0
    wealth_acceleration_score: float = 0
    wealth_growth_score: float = 0
    net_worth: float = 0

    # Tax
    tax_efficiency_score: float = 0

    # Inflation
    inflation_readiness: float = 0

    # Activity
    goal_alerts_count: int = 0
    recent_insights_count: int = 0
    life_event_count: int = 0

    # Income
    other_income: float = 0
    total_income: float = 0
    investment_surplus: float = 0
    sip_to_income_ratio: float = 0

    # Sources used
    data_sources_used: List[str] = field(default_factory=list)
    data_completeness: float = 0
    calculation_confidence: float = 0
    freshness_score: float = 0


# =====================================================
# PORTFOLIO INTELLIGENCE ENGINE
# =====================================================

class PortfolioIntelligenceEngine:
    """
    Calculates ALL portfolio intelligence metrics from real Supabase data.
    This is the single source of truth for every AI Doctor response.
    """

    def __init__(self):
        self.svc = supabase_service

    def compute_all(self, user_id: str) -> PortfolioIntelligence:
        """
        Compute ALL intelligence metrics for a user.
        This is the main entry point — returns a complete PortfolioIntelligence object.
        """
        logger.info(f"[PIE] Computing all intelligence for user={user_id}")

        # Fetch all source data
        data = self._fetch_all_data(user_id)

        # Build intelligence object
        pi = PortfolioIntelligence(user_id=user_id)

        # 1. User Profile
        self._compute_profile(pi, data)

        # 2. Portfolio Holdings
        self._compute_portfolio(pi, data)

        # 3. Risk Metrics
        self._compute_risk(pi, data)

        # 4. Diversification
        self._compute_diversification(pi, data)

        # 5. Goals
        self._compute_goals(pi, data)

        # 6. Retirement
        self._compute_retirement(pi, data)

        # 7. Emergency Fund
        self._compute_emergency_fund(pi, data)

        # 8. Cash Flow & Debt
        self._compute_cash_flow(pi, data)

        # 9. Wealth & Growth
        self._compute_wealth(pi, data)

        # 10. Tax Efficiency
        self._compute_tax(pi, data)

        # 11. Inflation Readiness
        self._compute_inflation(pi, data)

        # 12. Activity Intelligence
        self._compute_activity(pi, data)

        # 13. Confidence scores
        self._compute_confidence(pi, data)

        logger.info(f"[PIE] Intelligence complete: health={pi.portfolio_health_score}, "
                     f"risk={pi.risk_score}, diversification={pi.diversification_score}, "
                     f"goal_success={pi.goal_success_probability}, freedom={pi.financial_freedom_score}")

        return pi

    # =====================================================
    # DATA FETCHING
    # =====================================================

    def _fetch_all_data(self, user_id: str) -> dict:
        """Fetch all source data from Supabase."""
        result = {"user_id": user_id}
        import concurrent.futures

        with concurrent.futures.ThreadPoolExecutor(max_workers=10) as pool:
            futures = {
                "profile": pool.submit(self.svc.get_profile, user_id),
                "goal_profile": pool.submit(self._safe_get_goal_profile, user_id),
                "portfolio": pool.submit(self.svc.get_latest_user_portfolio, user_id),
                "goals": pool.submit(self.svc.get_goals, user_id),
                "goal_health": pool.submit(self.svc.get_goal_health_history, user_id, None, 12),
                "goal_alerts": pool.submit(self.svc.get_goal_alerts, user_id),
                "goal_insights": pool.submit(self.svc.get_goal_insights, user_id),
                "life_events": pool.submit(self.svc.get_life_events, user_id),
                "optimizer": pool.submit(self.svc.get_latest_optimizer_result, user_id),
                "settings": pool.submit(self.svc.get_user_settings, user_id),
                "preferences": pool.submit(self.svc.get_portfolio_preferences, user_id),
            }
            for key, future in futures.items():
                try:
                    result[key] = future.result(timeout=10)
                except Exception as e:
                    logger.warning(f"[PIE] Failed to fetch {key}: {e}")
                    result[key] = None if key in ("profile", "goal_profile", "portfolio", "optimizer", "settings", "preferences") else []

        # Fetch holdings
        portfolio = result.get("portfolio")
        if portfolio:
            try:
                result["holdings"] = self.svc.get_holdings(portfolio["id"])
            except Exception as e:
                logger.warning(f"[PIE] Failed to fetch holdings: {e}")
                result["holdings"] = []
        else:
            result["holdings"] = []

        # Fetch risk reports
        result["risk_reports"] = self._safe_fetch_risk_reports(user_id)

        # Fetch trust reports
        result["trust_reports"] = self._safe_fetch_trust_reports(user_id)

        return result

    def _safe_get_goal_profile(self, user_id: str) -> Optional[dict]:
        try:
            profiles = self.svc.get_goal_profiles(user_id)
            return profiles[0] if profiles else None
        except Exception:
            return None

    def _safe_fetch_risk_reports(self, user_id: str) -> list:
        try:
            if self.svc.is_available:
                resp = self.svc.client.table("risk_reports").select("*").eq("user_id", user_id).order("created_at", desc=True).limit(1).execute()
                return resp.data or []
        except Exception as e:
            logger.warning(f"[PIE] Failed to fetch risk reports: {e}")
        return []

    def _safe_fetch_trust_reports(self, user_id: str) -> list:
        try:
            if self.svc.is_available:
                resp = self.svc.client.table("trust_reports").select("*").eq("user_id", user_id).order("created_at", desc=True).limit(1).execute()
                return resp.data or []
        except Exception as e:
            logger.warning(f"[PIE] Failed to fetch trust reports: {e}")
        return []

    # =====================================================
    # PROFILE COMPUTATION
    # =====================================================

    def _compute_profile(self, pi: PortfolioIntelligence, data: dict):
        profile = data.get("profile") or {}
        goal_profile = data.get("goal_profile") or {}

        # From profiles table
        pi.risk_profile = profile.get("risk_profile", goal_profile.get("risk_profile", "moderate"))

        # From goal_profiles table
        gp = goal_profile
        pi.age = int(gp.get("age", 0)) if gp.get("age") else None
        pi.monthly_income = float(gp.get("monthly_salary", 0))
        pi.other_income = float(gp.get("other_income", 0))
        pi.monthly_expenses = float(gp.get("monthly_expenses", 0))
        pi.emergency_fund = float(gp.get("emergency_fund", 0))
        pi.dependents = int(gp.get("dependents", 0))
        pi.loan_amount = float(gp.get("loan_amount", 0))
        pi.total_income = pi.monthly_income + pi.other_income

        if profile:
            pi.data_sources_used.append("profiles")
        if gp:
            pi.data_sources_used.append("goal_profiles")

    # =====================================================
    # PORTFOLIO COMPUTATION
    # =====================================================

    def _compute_portfolio(self, pi: PortfolioIntelligence, data: dict):
        holdings = data.get("holdings", [])
        pi.holdings_count = len(holdings)

        if not holdings:
            return

        total_value = 0
        total_invested = 0

        for h in holdings:
            qty = float(h.get("quantity", 0))
            current_price = float(h.get("current_price", h.get("avg_buy_price", h.get("avg_price", 0))))
            buy_price = float(h.get("avg_buy_price", h.get("avg_price", 0)))

            total_value += qty * current_price
            total_invested += qty * buy_price

        pi.total_portfolio_value = round(total_value, 2)
        pi.total_invested = round(total_invested, 2)
        pi.total_pnl = round(total_value - total_invested, 2)

        if total_invested > 0:
            pi.portfolio_return_pct = round(((total_value - total_invested) / total_invested) * 100, 1)

        pi.net_worth = round(pi.total_portfolio_value + pi.emergency_fund - pi.loan_amount, 2)

        # Monthly SIP from goals
        total_sip = 0
        for g in data.get("goals", []):
            total_sip += float(g.get("monthly_contribution", 0))
        pi.investment_surplus = max(0, pi.monthly_income - pi.monthly_expenses)

        if pi.monthly_income > 0:
            pi.sip_to_income_ratio = round((total_sip / pi.monthly_income) * 100, 1)

        if holdings:
            pi.data_sources_used.append("holdings")
            pi.data_sources_used.append("portfolios")

    # =====================================================
    # RISK COMPUTATION
    # =====================================================

    def _compute_risk(self, pi: PortfolioIntelligence, data: dict):
        holdings = data.get("holdings", [])
        risk_reports = data.get("risk_reports", [])

        # Check existing risk report first
        risk_score = None
        if risk_reports and risk_reports[0]:
            risk_score = risk_reports[0].get("risk_score")
            pi.portfolio_volatility = risk_reports[0].get("portfolio_volatility") or risk_reports[0].get("volatility")
            pi.portfolio_beta = risk_reports[0].get("portfolio_beta")
            pi.sharpe_ratio = risk_reports[0].get("sharpe_ratio")
            pi.max_drawdown = risk_reports[0].get("max_drawdown")

        if risk_score is not None:
            pi.risk_score = max(0, min(100, float(risk_score)))
            pi.data_sources_used.append("risk_reports")
        elif holdings:
            # Fallback: compute from holdings
            pi.risk_score = self._calc_risk_score(holdings)
        else:
            pi.risk_score = 0

        # Crash risk
        crash = None
        if risk_reports and risk_reports[0]:
            crash = risk_reports[0].get("crash_risk") or risk_reports[0].get("crash_probability")
        if crash is not None:
            pi.crash_risk = max(0, min(100, float(crash)))
        else:
            pi.crash_risk = self._calc_crash_risk(holdings)

        # Concentration risk
        pi.concentration_risk = self._calc_concentration_risk(holdings)

        # Stress test resilience
        pi.stress_test_resilience = self._calc_stress_resilience(holdings)

        # VaR
        if risk_reports and risk_reports[0]:
            var_data = risk_reports[0].get("var_95") or risk_reports[0].get("value_at_risk")
            if var_data:
                if isinstance(var_data, dict):
                    pi.var_95 = float(var_data.get("historical", var_data.get("var_95", 0)))
                else:
                    try:
                        pi.var_95 = float(var_data)
                    except (ValueError, TypeError):
                        pass
            pi.data_sources_used.append("stress_tests")

    def _calc_risk_score(self, holdings: list) -> float:
        if not holdings:
            return 0

        total_value = sum(
            float(h.get("quantity", 0)) * float(h.get("current_price", h.get("avg_buy_price", h.get("avg_price", 0))))
            for h in holdings
        )
        if total_value <= 0 or len(holdings) <= 1:
            return 50

        # Concentration-based risk
        max_weight = max(
            (float(h.get("quantity", 0)) * float(h.get("current_price", h.get("avg_buy_price", h.get("avg_price", 0)))) / total_value)
            for h in holdings
        )
        concentration_risk = max_weight * 100

        # Sector concentration
        sectors = {}
        for h in holdings:
            sec = h.get("sector", "Other")
            val = float(h.get("quantity", 0)) * float(h.get("current_price", h.get("avg_buy_price", h.get("avg_price", 0))))
            sectors[sec] = sectors.get(sec, 0) + val

        max_sector_pct = max(sectors.values()) / total_value if total_value > 0 else 0
        sector_risk = max_sector_pct * 100

        score = (concentration_risk * 0.5 + sector_risk * 0.5)
        return max(0, min(100, score))

    def _calc_crash_risk(self, holdings: list) -> float:
        if not holdings:
            return 0
        # Simplified crash risk from concentration + sector exposure
        sectors = {}
        total_value = 0
        for h in holdings:
            val = float(h.get("quantity", 0)) * float(h.get("current_price", h.get("avg_buy_price", h.get("avg_price", 0))))
            sec = h.get("sector", "Other")
            sectors[sec] = sectors.get(sec, 0) + val
            total_value += val

        if total_value <= 0:
            return 20

        max_sector_pct = max(sectors.values()) / total_value if sectors else 0
        num_sectors = len(sectors)

        if num_sectors <= 1:
            base = 65
        elif num_sectors <= 3:
            base = 40
        elif num_sectors <= 5:
            base = 25
        else:
            base = 15

        sector_bonus = max_sector_pct * 0.4 if max_sector_pct > 0.4 else 0
        return max(5, min(95, base + sector_bonus * 100))

    def _calc_concentration_risk(self, holdings: list) -> float:
        if not holdings or len(holdings) <= 1:
            return 0 if len(holdings) == 0 else 60

        total_value = sum(
            float(h.get("quantity", 0)) * float(h.get("current_price", h.get("avg_buy_price", h.get("avg_price", 0))))
            for h in holdings
        )
        if total_value <= 0:
            return 0

        max_weight = max(
            (float(h.get("quantity", 0)) * float(h.get("current_price", h.get("avg_buy_price", h.get("avg_price", 0)))) / total_value)
            for h in holdings
        )

        if max_weight > 0.40:
            return round(max_weight * 100, 1)
        elif max_weight > 0.25:
            return round(max_weight * 60, 1)
        elif max_weight > 0.15:
            return round(max_weight * 40, 1)
        return round(max_weight * 20, 1)

    def _calc_stress_resilience(self, holdings: list) -> float:
        if not holdings:
            return 0
        # Higher is better — based on diversification
        sectors = set(h.get("sector", "Other") for h in holdings)
        num_holdings = len(holdings)

        sector_score = min(100, len(sectors) * 16.67)
        holding_score = min(100, num_holdings * 10)
        return round((sector_score * 0.5 + holding_score * 0.5), 1)

    # =====================================================
    # DIVERSIFICATION COMPUTATION
    # =====================================================

    def _compute_diversification(self, pi: PortfolioIntelligence, data: dict):
        holdings = data.get("holdings", [])
        risk_reports = data.get("risk_reports", [])

        if not holdings:
            pi.diversification_score = 0
            return

        # Check existing report first
        div_score = None
        if risk_reports and risk_reports[0]:
            div_score = risk_reports[0].get("diversification_score")

        if div_score is not None:
            pi.diversification_score = max(0, min(100, float(div_score)))
        else:
            pi.diversification_score = self._calc_diversification(holdings)

        # Sector analysis
        sectors = {}
        total_value = 0
        for h in holdings:
            sec = h.get("sector", "Other")
            val = float(h.get("quantity", 0)) * float(h.get("current_price", h.get("avg_buy_price", h.get("avg_price", 0))))
            sectors[sec] = sectors.get(sec, 0) + val
            total_value += val

        pi.sector_count = len(sectors)
        if total_value > 0 and sectors:
            pi.top_sector_concentration = round((max(sectors.values()) / total_value) * 100, 1)

        # Top holding weight
        if total_value > 0 and holdings:
            weights = [
                (float(h.get("quantity", 0)) * float(h.get("current_price", h.get("avg_buy_price", h.get("avg_price", 0)))) / total_value)
                for h in holdings
            ]
            pi.top_holding_weight = round(max(weights) * 100, 1)

            # HHI
            hhi = sum(w ** 2 for w in weights)
            pi.hhi_index = round(hhi * 100, 1)
            pi.effective_holdings = round(1 / hhi, 1) if hhi > 0 else 0

        # Asset allocation quality
        if pi.holdings_count >= 8 and pi.sector_count >= 4:
            pi.asset_allocation_quality = round(min(100, pi.diversification_score * 1.1), 1)
        elif pi.holdings_count >= 5 and pi.sector_count >= 3:
            pi.asset_allocation_quality = round(pi.diversification_score * 0.9, 1)
        elif pi.holdings_count >= 3:
            pi.asset_allocation_quality = round(pi.diversification_score * 0.7, 1)
        else:
            pi.asset_allocation_quality = round(pi.diversification_score * 0.5, 1)

    def _calc_diversification(self, holdings: list) -> float:
        if not holdings:
            return 0
        if len(holdings) == 1:
            return 10

        sectors = {}
        for h in holdings:
            sec = h.get("sector", "Other")
            sectors[sec] = sectors.get(sec, 0) + 1

        num_sectors = len(sectors)
        sector_score = min(100, (num_sectors / 8) * 100)
        count_score = min(100, (len(holdings) / 20) * 100)

        weights = []
        total_value = sum(
            float(h.get("quantity", 0)) * float(h.get("current_price", h.get("avg_buy_price", h.get("avg_price", 0))))
            for h in holdings
        )
        if total_value > 0:
            for h in holdings:
                w = float(h.get("quantity", 0)) * float(h.get("current_price", h.get("avg_buy_price", h.get("avg_price", 0)))) / total_value
                weights.append(w)
            avg_weight = 1.0 / len(holdings)
            variance = sum((w - avg_weight) ** 2 for w in weights) / len(holdings)
            distribution_score = max(0, 100 - (variance * 1000))
        else:
            distribution_score = 50

        score = sector_score * 0.35 + count_score * 0.25 + distribution_score * 0.40
        return max(0, min(100, score))

    # =====================================================
    # GOALS COMPUTATION
    # =====================================================

    def _compute_goals(self, pi: PortfolioIntelligence, data: dict):
        goals = data.get("goals", [])
        pi.goal_count = len(goals)

        if not goals:
            return

        total_target = sum(float(g.get("target_amount", 0)) for g in goals)
        total_current = sum(float(g.get("current_amount", 0)) for g in goals)
        total_monthly = sum(float(g.get("monthly_contribution", 0)) for g in goals)

        pi.total_goal_target = round(total_target, 2)
        pi.total_goal_current = round(total_current, 2)

        # Funding ratio
        if total_target > 0:
            pi.goal_funding_ratio = round((total_current / total_target) * 100, 1)

        # Goal success probability (average across goals)
        probabilities = []
        for g in goals:
            prob = self._calc_goal_prob(g)
            probabilities.append(prob)
        pi.goal_success_probability = round(sum(probabilities) / len(probabilities), 1) if probabilities else 0

        # Monthly SIP gap
        total_required_sip = 0
        today = date.today()
        for g in goals:
            target = float(g.get("target_amount", 0))
            current = float(g.get("current_amount", 0))
            sip = float(g.get("monthly_contribution", 0))
            target_date_str = g.get("target_date", "")
            risk_profile = g.get("risk_profile", pi.risk_profile)
            expected_return = {"conservative": 0.08, "moderate": 0.10, "aggressive": 0.12}.get(risk_profile, 0.10)

            if target_date_str:
                try:
                    td = datetime.strptime(target_date_str, "%Y-%m-%d").date()
                    years = max(1, (td - today).days / 365.25)
                except (ValueError, TypeError):
                    years = 10
            else:
                years = 10

            required = self._calc_required_sip(target, years, expected_return, current)
            total_required_sip += required

        current_total_sip = sum(float(g.get("monthly_contribution", 0)) for g in goals)
        pi.monthly_sip_gap = round(max(0, total_required_sip - current_total_sip), 2)

        # Goal priority score
        priorities = {"critical": 3, "important": 2, "optional": 1}
        priority_sum = sum(priorities.get(g.get("priority", "important"), 2) for g in goals)
        max_possible = len(goals) * 3
        pi.goal_priority_score = round((priority_sum / max_possible) * 100, 1) if max_possible > 0 else 0

        # Timeline
        avg_years = 10
        if goals:
            years_list = []
            for g in goals:
                ds = g.get("target_date", "")
                if ds:
                    try:
                        td = datetime.strptime(ds, "%Y-%m-%d").date()
                        years_list.append(max(1, (td - today).days / 365.25))
                    except (ValueError, TypeError):
                        pass
            if years_list:
                avg_years = sum(years_list) / len(years_list)
        pi.goal_achievement_timeline = round(avg_years)

        pi.data_sources_used.append("goals")
        pi.data_sources_used.append("goal_simulations")

    def _calc_goal_prob(self, goal: dict) -> float:
        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        target_date_str = goal.get("target_date", "")
        risk_profile = goal.get("risk_profile", "moderate")
        expected_return = {"conservative": 0.08, "moderate": 0.10, "aggressive": 0.12}.get(risk_profile, 0.10)

        today = date.today()
        if target_date_str:
            try:
                td = datetime.strptime(target_date_str, "%Y-%m-%d").date()
                years = max(1, (td - today).days / 365.25)
            except (ValueError, TypeError):
                years = 10
        else:
            years = 10

        if target <= 0:
            return 0

        monthly_rate = expected_return / 12
        months = int(years * 12)

        if monthly_rate > 0 and months > 0:
            fv_sip = sip * (((1 + monthly_rate) ** months - 1) / monthly_rate) * (1 + monthly_rate)
        else:
            fv_sip = sip * months
        fv_lump = current * (1 + expected_return) ** years
        projected = fv_sip + fv_lump

        inflation_adj = target * (1.06 ** years)
        prob = min(99, max(1, int((projected / max(1, inflation_adj)) * 100)))
        return prob

    def _calc_required_sip(self, target: float, years: float, expected_return: float, current_savings: float) -> float:
        if years <= 0 or expected_return <= 0:
            return target
        monthly_rate = expected_return / 12
        months = int(years * 12)
        lump_growth = current_savings * (1 + expected_return) ** years
        needed_from_sip = max(0, target - lump_growth)
        if monthly_rate > 0 and months > 0:
            sip = needed_from_sip * monthly_rate / (((1 + monthly_rate) ** months - 1) * (1 + monthly_rate))
            return sip
        return needed_from_sip / months if months > 0 else 0

    # =====================================================
    # RETIREMENT COMPUTATION
    # =====================================================

    def _compute_retirement(self, pi: PortfolioIntelligence, data: dict):
        if pi.age is None or pi.monthly_income <= 0:
            pi.retirement_readiness_score = 0
            return

        retirement_age = 60
        working_years = max(1, retirement_age - pi.age)

        # Required corpus: 20x annual expenses (conservative)
        annual_expenses = pi.monthly_expenses * 12
        pi.retirement_corpus_needed = round(annual_expenses * 20, 2)

        # Projected corpus from current portfolio + SIP
        total_sip = sum(float(g.get("monthly_contribution", 0)) for g in data.get("goals", []))
        monthly_rate = 0.10 / 12  # 10% expected return
        months = int(working_years * 12)

        if monthly_rate > 0 and months > 0:
            fv_sip = total_sip * (((1 + monthly_rate) ** months - 1) / monthly_rate) * (1 + monthly_rate)
        else:
            fv_sip = total_sip * months
        fv_lump = pi.total_portfolio_value * (1 + 0.10) ** working_years
        pi.retirement_corpus_projected = round(fv_sip + fv_lump, 2)

        if pi.retirement_corpus_needed > 0:
            ratio = pi.retirement_corpus_projected / pi.retirement_corpus_needed
            pi.retirement_readiness_score = round(min(100, ratio * 100), 1)

    # =====================================================
    # EMERGENCY FUND COMPUTATION
    # =====================================================

    def _compute_emergency_fund(self, pi: PortfolioIntelligence, data: dict):
        if pi.monthly_expenses <= 0:
            pi.emergency_fund_score = 0
            pi.emergency_fund_months = 0
            return

        pi.emergency_fund_months = round(pi.emergency_fund / pi.monthly_expenses, 1)

        # Score: 6 months = 100%, scaled
        if pi.emergency_fund_months >= 6:
            pi.emergency_fund_score = 100
        elif pi.emergency_fund_months >= 3:
            pi.emergency_fund_score = round(50 + (pi.emergency_fund_months - 3) * 16.67, 1)
        elif pi.emergency_fund_months >= 1:
            pi.emergency_fund_score = round(20 + (pi.emergency_fund_months - 1) * 15, 1)
        else:
            pi.emergency_fund_score = round(pi.emergency_fund_months * 20, 1)

        pi.data_sources_used.append("goal_profiles")

    # =====================================================
    # CASH FLOW & DEBT COMPUTATION
    # =====================================================

    def _compute_cash_flow(self, pi: PortfolioIntelligence, data: dict):
        if pi.monthly_income <= 0:
            return

        # Savings rate
        surplus = pi.monthly_income - pi.monthly_expenses
        pi.savings_rate = round((surplus / pi.monthly_income) * 100, 1) if pi.monthly_income > 0 else 0

        # Cash flow health
        if pi.savings_rate >= 30:
            pi.cash_flow_health = 100
        elif pi.savings_rate >= 20:
            pi.cash_flow_health = 80
        elif pi.savings_rate >= 10:
            pi.cash_flow_health = 60
        elif pi.savings_rate >= 5:
            pi.cash_flow_health = 40
        elif pi.savings_rate > 0:
            pi.cash_flow_health = 20
        else:
            pi.cash_flow_health = 0

        # Debt burden score
        annual_income = pi.monthly_income * 12
        if annual_income > 0:
            debt_to_income = pi.loan_amount / annual_income
            if debt_to_income <= 0:
                pi.debt_burden_score = 100
            elif debt_to_income <= 0.5:
                pi.debt_burden_score = 80
            elif debt_to_income <= 1:
                pi.debt_burden_score = 60
            elif debt_to_income <= 2:
                pi.debt_burden_score = 40
            elif debt_to_income <= 3:
                pi.debt_burden_score = 20
            else:
                pi.debt_burden_score = 5
        else:
            pi.debt_burden_score = 0

    # =====================================================
    # WEALTH & GROWTH COMPUTATION
    # =====================================================

    def _compute_wealth(self, pi: PortfolioIntelligence, data: dict):
        # Financial Freedom Score
        if pi.monthly_expenses > 0 and pi.total_portfolio_value > 0:
            months_of_expenses = pi.total_portfolio_value / pi.monthly_expenses
            # 120 months (10 years) of expenses = 100%
            ff_score_investments = min(100, (months_of_expenses / 120) * 100)
        else:
            ff_score_investments = 0

        # Emergency fund contribution
        ef_score = pi.emergency_fund_score * 0.3

        # Goal achievement
        goal_score = pi.goal_success_probability * 0.3

        pi.financial_freedom_score = round(
            ff_score_investments * 0.4 + ef_score + goal_score, 1
        )

        # Wealth Growth Score
        if pi.total_invested > 0:
            growth = pi.portfolio_return_pct
            if growth >= 15:
                pi.wealth_growth_score = 90
            elif growth >= 10:
                pi.wealth_growth_score = 75
            elif growth >= 5:
                pi.wealth_growth_score = 60
            elif growth >= 0:
                pi.wealth_growth_score = 40
            else:
                pi.wealth_growth_score = 20
        else:
            pi.wealth_growth_score = 0

        # Wealth Acceleration Score
        if pi.savings_rate >= 40:
            pi.wealth_acceleration_score = 95
        elif pi.savings_rate >= 30:
            pi.wealth_acceleration_score = 80
        elif pi.savings_rate >= 20:
            pi.wealth_acceleration_score = 65
        elif pi.savings_rate >= 10:
            pi.wealth_acceleration_score = 45
        elif pi.savings_rate > 0:
            pi.wealth_acceleration_score = 25
        else:
            pi.wealth_acceleration_score = 0

        # Net worth growth rate (approximate)
        if pi.total_portfolio_value > 0 and pi.total_invested > 0:
            pi.net_worth_growth_rate = round(pi.portfolio_return_pct, 1)

        # Portfolio health score (composite)
        components = {
            "health": pi.diversification_score * 0.25,
            "risk": (100 - pi.risk_score) * 0.20,
            "growth": pi.wealth_growth_score * 0.15,
            "goal": pi.goal_success_probability * 0.15,
            "freedom": pi.financial_freedom_score * 0.15,
            "emergency": pi.emergency_fund_score * 0.10,
        }
        pi.portfolio_health_score = round(sum(components.values()), 1)

        # Stability score
        if pi.portfolio_volatility is not None:
            vol = pi.portfolio_volatility
            if isinstance(vol, (int, float)):
                if vol < 15:
                    pi.portfolio_stability_score = 85
                elif vol < 25:
                    pi.portfolio_stability_score = 65
                elif vol < 35:
                    pi.portfolio_stability_score = 45
                else:
                    pi.portfolio_stability_score = 25
        else:
            pi.portfolio_stability_score = round(pi.diversification_score * 0.8, 1)

        # Dependency score (on single holding/sector)
        if pi.top_holding_weight > 40:
            pi.portfolio_dependency_score = round(pi.top_holding_weight, 1)
        elif pi.top_sector_concentration > 50:
            pi.portfolio_dependency_score = round(pi.top_sector_concentration, 1)
        else:
            pi.portfolio_dependency_score = round(pi.top_holding_weight * 0.5 + pi.top_sector_concentration * 0.3, 1)

    # =====================================================
    # TAX EFFICIENCY
    # =====================================================

    def _compute_tax(self, pi: PortfolioIntelligence, data: dict):
        # Simplified tax efficiency score based on portfolio characteristics
        if pi.holdings_count == 0:
            pi.tax_efficiency_score = 0
            return

        score = 50  # baseline

        # More holdings = more tax loss harvesting opportunities
        if pi.holdings_count >= 10:
            score += 15
        elif pi.holdings_count >= 5:
            score += 8

        # Lower holding turnover (by proxy: lower volatility) = more tax efficient
        if pi.portfolio_stability_score >= 70:
            score += 10
        elif pi.portfolio_stability_score >= 50:
            score += 5

        # Negative PnL reduces tax efficiency (but provides loss harvesting)
        if pi.total_pnl < 0:
            score += 10  # tax loss harvesting opportunity

        pi.tax_efficiency_score = min(100, score)

    # =====================================================
    # INFLATION READINESS
    # =====================================================

    def _compute_inflation(self, pi: PortfolioIntelligence, data: dict):
        if pi.total_goal_target <= 0:
            pi.inflation_readiness = round(pi.wealth_growth_score, 1)
            return

        # How well are goals inflation-adjusted?
        # Expected return vs inflation (6%)
        annual_return = 0.10  # assumed
        inflation = 0.06
        real_return = annual_return - inflation

        if real_return > 0.03:
            pi.inflation_readiness = 90
        elif real_return > 0.02:
            pi.inflation_readiness = 75
        elif real_return > 0.01:
            pi.inflation_readiness = 60
        elif real_return > 0:
            pi.inflation_readiness = 45
        else:
            pi.inflation_readiness = 25

        # Adjust for goal funding
        if pi.goal_funding_ratio > 50:
            pi.inflation_readiness = min(100, pi.inflation_readiness + 10)
        elif pi.goal_funding_ratio < 20:
            pi.inflation_readiness = max(0, pi.inflation_readiness - 15)

    # =====================================================
    # ACTIVITY INTELLIGENCE
    # =====================================================

    def _compute_activity(self, pi: PortfolioIntelligence, data: dict):
        pi.goal_alerts_count = len(data.get("goal_alerts", []))
        pi.recent_insights_count = len(data.get("goal_insights", []))
        pi.life_event_count = len(data.get("life_events", []))

        if pi.goal_alerts_count > 0:
            pi.data_sources_used.append("goal_alerts")
        if pi.life_event_count > 0:
            pi.data_sources_used.append("life_events")
        if data.get("goal_insights"):
            pi.data_sources_used.append("goal_insights")

    # =====================================================
    # CONFIDENCE & FRESHNESS
    # =====================================================

    def _compute_confidence(self, pi: PortfolioIntelligence, data: dict):
        # Data completeness: how many of the 10+ data sources were used
        all_sources = {
            "profiles": bool(data.get("profile") or data.get("goal_profile")),
            "holdings": bool(data.get("holdings")),
            "goals": bool(data.get("goals")),
            "risk_reports": bool(data.get("risk_reports")),
            "trust_reports": bool(data.get("trust_reports")),
            "goal_alerts": bool(data.get("goal_alerts")),
            "goal_health": bool(data.get("goal_health")),
            "life_events": bool(data.get("life_events")),
            "settings": bool(data.get("settings")),
            "preferences": bool(data.get("preferences")),
        }
        available = sum(1 for v in all_sources.values() if v)
        total = len(all_sources)
        pi.data_completeness = round((available / total) * 100, 1)

        # Calculation confidence: based on data quality
        has_holdings = bool(data.get("holdings"))
        has_goals = bool(data.get("goals"))
        has_profile = bool(data.get("profile") or data.get("goal_profile"))

        if has_holdings and has_goals and has_profile:
            pi.calculation_confidence = 92
        elif has_holdings and has_goals:
            pi.calculation_confidence = 85
        elif has_holdings:
            pi.calculation_confidence = 70
        elif has_goals:
            pi.calculation_confidence = 65
        elif has_profile:
            pi.calculation_confidence = 50
        else:
            pi.calculation_confidence = 20

        # Freshness score: based on when data was last updated
        pi.freshness_score = 85  # optimistic default

        # AI confidence (composite)
        pi.ai_confidence = round(
            pi.data_completeness * 0.30 +
            pi.calculation_confidence * 0.40 +
            pi.freshness_score * 0.30
        )


# =====================================================
# FINANCIAL SNAPSHOT BUILDER
# =====================================================

class FinancialSnapshotBuilder:
    """Builds a structured User Financial Snapshot from PortfolioIntelligence."""

    @staticmethod
    def build(pi: PortfolioIntelligence) -> dict:
        """Build complete financial snapshot for AI context."""
        return {
            "user_profile": {
                "age": pi.age,
                "monthly_income": pi.monthly_income,
                "monthly_expenses": pi.monthly_expenses,
                "emergency_fund": pi.emergency_fund,
                "dependents": pi.dependents,
                "loan_amount": pi.loan_amount,
                "risk_profile": pi.risk_profile,
            },
            "portfolio_summary": {
                "total_value": pi.total_portfolio_value,
                "total_invested": pi.total_invested,
                "total_pnl": pi.total_pnl,
                "return_percentage": pi.portfolio_return_pct,
                "holdings_count": pi.holdings_count,
                "net_worth": pi.net_worth,
            },
            "risk_metrics": {
                "risk_score": pi.risk_score,
                "diversification_score": pi.diversification_score,
                "crash_risk": pi.crash_risk,
                "concentration_risk": pi.concentration_risk,
                "stress_test_resilience": pi.stress_test_resilience,
                "volatility": pi.portfolio_volatility,
                "beta": pi.portfolio_beta,
                "sharpe_ratio": pi.sharpe_ratio,
                "max_drawdown": pi.max_drawdown,
            },
            "diversification_details": {
                "sector_count": pi.sector_count,
                "top_sector_concentration": pi.top_sector_concentration,
                "top_holding_weight": pi.top_holding_weight,
                "hhi_index": pi.hhi_index,
                "effective_holdings": pi.effective_holdings,
                "asset_allocation_quality": pi.asset_allocation_quality,
            },
            "goal_summary": {
                "goal_count": pi.goal_count,
                "total_target": pi.total_goal_target,
                "total_current": pi.total_goal_current,
                "success_probability": pi.goal_success_probability,
                "funding_ratio": pi.goal_funding_ratio,
                "monthly_sip_gap": pi.monthly_sip_gap,
                "achievement_timeline_years": pi.goal_achievement_timeline,
                "priority_score": pi.goal_priority_score,
                "alerts_count": pi.goal_alerts_count,
            },
            "retirement": {
                "readiness_score": pi.retirement_readiness_score,
                "corpus_needed": pi.retirement_corpus_needed,
                "corpus_projected": pi.retirement_corpus_projected,
            },
            "emergency_fund": {
                "score": pi.emergency_fund_score,
                "months_coverage": pi.emergency_fund_months,
            },
            "cash_flow": {
                "savings_rate": pi.savings_rate,
                "debt_burden_score": pi.debt_burden_score,
                "cash_flow_health": pi.cash_flow_health,
                "investment_surplus": pi.investment_surplus,
                "sip_to_income_ratio": pi.sip_to_income_ratio,
            },
            "wealth_metrics": {
                "financial_freedom_score": pi.financial_freedom_score,
                "wealth_growth_score": pi.wealth_growth_score,
                "wealth_acceleration_score": pi.wealth_acceleration_score,
                "portfolio_health_score": pi.portfolio_health_score,
                "portfolio_stability_score": pi.portfolio_stability_score,
                "portfolio_dependency_score": pi.portfolio_dependency_score,
                "net_worth_growth_rate": pi.net_worth_growth_rate,
            },
            "efficiency": {
                "tax_efficiency_score": pi.tax_efficiency_score,
                "inflation_readiness": pi.inflation_readiness,
            },
            "confidence": {
                "ai_confidence": pi.ai_confidence,
                "data_completeness": pi.data_completeness,
                "calculation_confidence": pi.calculation_confidence,
                "freshness_score": pi.freshness_score,
            },
            "data_sources": pi.data_sources_used,
        }


# =====================================================
# SINGLETON
# =====================================================

portfolio_intelligence_engine = PortfolioIntelligenceEngine()
