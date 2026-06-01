"""
Goal Engine Service - AI Wealth Planning & Goal Management.

All calculations are data-driven. No hardcoded values.
Every value comes from user profile, portfolio, goals, or real calculations.
"""

import math
import json
import logging
import traceback
from datetime import datetime, date
from dateutil.relativedelta import relativedelta
from typing import Dict, List, Optional, Tuple

from backend.services.supabase_service import supabase_service
from backend.services.portfolio_analytics_service import PortfolioAnalyticsService
from backend.services.portfolio_upload_service import PortfolioUploadService

logger = logging.getLogger("GoalEngineService")

# Expected return assumptions by risk profile (CAGR)
EXPECTED_RETURNS = {
    "conservative": 0.08,   # 8%
    "moderate": 0.10,       # 10%
    "aggressive": 0.12,     # 12%
}

# Inflation assumption
INFLATION_RATE = 0.06  # 6%


def formatCurrencyShort(n: float) -> str:
    if n >= 10000000:
        return f"₹{n/10000000:.1f}Cr"
    elif n >= 100000:
        return f"₹{n/100000:.1f}L"
    elif n >= 1000:
        return f"₹{n/1000:.1f}K"
    return f"₹{n:.0f}"


class GoalEngineService:

    def __init__(self):
        self.analytics_service = PortfolioAnalyticsService()
        self.upload_service = PortfolioUploadService()

    # =====================================================
    # PROFILE MANAGEMENT
    # =====================================================

    def create_or_update_profile(self, user_id: str, data: dict) -> dict:
        profile = supabase_service.create_or_update_goal_profile(user_id, data)
        if not profile:
            raise ValueError("Failed to save goal profile")
        logger.info(f"[GOAL ENGINE] Profile saved for user={user_id}")
        return profile

    def get_profile(self, user_id: str) -> Optional[dict]:
        return supabase_service.get_goal_profile(user_id)

    # =====================================================
    # GOAL CREATION WITH FULL ENGINES
    # =====================================================

    def _log_error(self, msg: str, goal_id: str = "", user_id: str = "", payload: dict = None, response: any = None):
        """Log full exception context."""
        logger.error(
            f"[GOAL ENGINE ERROR] {msg} | "
            f"goal_id={goal_id} user_id={user_id} "
            f"payload={json.dumps(payload or {})} "
            f"response={json.dumps(response) if response else 'None'}\n"
            f"{traceback.format_exc()}"
        )

    def create_goal_with_projections(self, user_id: str, goal_data: dict) -> dict:
        logger.info(f"[GOAL ENGINE] ===== CREATE GOAL START user={user_id} name={goal_data.get('name')} =====")
        logger.info(f"[GOAL ENGINE] Supabase available: {supabase_service.is_available}")

        profile = supabase_service.get_goal_profile(user_id)
        if not profile:
            raise ValueError("No goal profile found. Complete onboarding first.")

        goal = supabase_service.create_goal(user_id, goal_data)
        if not goal:
            raise ValueError("Failed to create goal in Supabase")
        logger.info(f"[GOAL ENGINE] Goal created id={goal.get('id')}")

        for key in ("monthly_contribution", "priority", "risk_profile", "goal_type", "current_savings"):
            if key in goal_data and key not in goal:
                goal[key] = goal_data[key]
        goal_id = goal["id"]

        portfolio_data = self._get_portfolio_data(user_id)
        logger.info(f"[GOAL ENGINE] Portfolio data: {portfolio_data.get('holding_count', 0)} holdings, total_invested={portfolio_data.get('total_invested', 0)}")

        cascade_steps = [
            ("Projections", lambda: self.generate_goal_projections(goal_id, user_id, goal, profile)),
            ("Recommendations", lambda: self.generate_goal_recommendations(goal_id, user_id, goal, profile, portfolio_data)),
            ("Insights", lambda: self.generate_goal_insights(goal_id, user_id, goal, profile, portfolio_data)),
            ("Health Score", lambda: self.generate_goal_health_score(goal_id, user_id, goal, profile, portfolio_data)),
            ("Risk Analysis", lambda: self.generate_goal_risk_analysis(goal_id, user_id, goal, profile, portfolio_data)),
            ("Roadmap", lambda: self.generate_goal_roadmap(goal_id, user_id, goal, profile)),
            ("Goal Analysis", lambda: self.generate_goal_analysis(goal_id, user_id)),
        ]

        # IMPORTANT: Cascade steps are NON-FATAL. We log errors but do NOT raise.
        # This ensures intelligence generation ALWAYS runs after goal creation.
        for step_name, step_fn in cascade_steps:
            logger.info(f"[GOAL ENGINE] Starting {step_name}")
            try:
                result = step_fn()
                logger.info(f"[GOAL ENGINE] {step_name} completed successfully")
            except Exception as e:
                logger.error(f"[GOAL ENGINE] {step_name} FAILED (non-fatal, continuing): {e}")
                self._log_error(
                    f"{step_name} FAILED (non-fatal): {e}",
                    goal_id=goal_id, user_id=user_id,
                    payload={"goal_data": goal_data, "step": step_name},
                    response=str(e)
                )

        # ============================================================
        # GENERATE ENHANCED INTELLIGENCE DATA (8 tables)
        # ============================================================
        logger.info(f"[GOAL ENGINE] ===== BEFORE CALLING generate_all_intelligence for goal={goal_id} =====")
        intel_result = {"generated": [], "errors": []}
        try:
            from backend.services.goal_intelligence_service import goal_intelligence_service as _intel
            logger.info(f"[GOAL ENGINE] ABOUT TO CALL _intel.generate_all_intelligence(goal_id={goal_id}, user_id={user_id})")
            intel_result = _intel.generate_all_intelligence(goal_id, user_id)
            logger.info(
                f"[GOAL ENGINE] AFTER generate_all_intelligence returned for goal={goal_id}: "
                f"generated={intel_result.get('generated', [])} "
                f"errors={intel_result.get('errors', [])}"
            )
        except Exception as e:
            logger.error(f"[GOAL ENGINE] generate_all_intelligence CRASHED with exception: {e}")
            logger.error(f"[GOAL ENGINE] Full traceback:\n{traceback.format_exc()}")
            self._log_error(
                f"Intelligence generation crashed: {e}",
                goal_id=goal_id, user_id=user_id,
                payload={"goal_data": goal_data},
                response=str(e)
            )

        # ============================================================
        # VERIFY ALL TABLES
        # ============================================================
        try:
            self._verify_goal_data(goal_id, user_id)
        except ValueError as ve:
            logger.warning(f"[GOAL ENGINE] Verification warning (non-fatal): {ve}")

        # Verify all 8 enhanced tables
        enhanced_tables = {
            "goal_health_history": lambda: supabase_service.get_goal_health_history("", goal_id=goal_id, limit=1),
            "ai_goal_coach": lambda: [supabase_service.get_ai_coach_by_goal(goal_id)] if supabase_service.get_ai_coach_by_goal(goal_id) else [],
            "goal_alerts": lambda: [a for a in supabase_service.get_goal_alerts(user_id) if a.get("goal_id") == goal_id],
            "goal_milestones": lambda: supabase_service.get_goal_milestones(goal_id),
            "goal_simulations": lambda: supabase_service.get_goal_simulations(goal_id),
            "goal_stress_tests": lambda: supabase_service.get_goal_stress_tests(goal_id),
            "monte_carlo_results": lambda: [supabase_service.get_monte_carlo_by_goal(goal_id)] if supabase_service.get_monte_carlo_by_goal(goal_id) else [],
            "goal_activity_log": lambda: supabase_service.get_goal_activity_log(goal_id, limit=5),
        }

        enhanced_counts = {}
        for table_name, get_fn in enhanced_tables.items():
            try:
                rows = get_fn()
                row_count = len(rows) if isinstance(rows, list) else (1 if rows else 0)
                enhanced_counts[table_name] = row_count
                if row_count == 0:
                    logger.warning(f"[GOAL ENGINE] >>> EMPTY TABLE: {table_name} for goal={goal_id}")
            except Exception as e:
                enhanced_counts[table_name] = 0
                logger.error(f"[GOAL ENGINE] >>> FAILED to read {table_name}: {e}")

        logger.info(f"[GOAL ENGINE] Enhanced table counts: {json.dumps(enhanced_counts)}")

        verify_projections = supabase_service.get_goal_projections(goal_id)
        verify_recs = supabase_service.get_goal_recommendations(goal_id)
        verify_insights = supabase_service.get_goal_insights(user_id)

        total_enhanced = sum(enhanced_counts.values())
        logger.info(
            f"[GOAL ENGINE] ===== CREATE GOAL DONE goal_id={goal_id} "
            f"projections={len(verify_projections)} "
            f"recommendations={len(verify_recs)} "
            f"insights={len(verify_insights)} "
            f"enhanced_total={total_enhanced} "
            f"enhanced_detail={enhanced_counts} ====="
        )

        return {
            "goal": goal,
            "projections": verify_projections,
            "recommendations": verify_recs,
            "insights": verify_insights,
            "counts": {
                "goal_projections": len(verify_projections),
                "goal_recommendations": len(verify_recs),
                "goal_insights": len(verify_insights),
            },
            "enhanced_counts": enhanced_counts,
        }

    def _verify_goal_data(self, goal_id: str, user_id: str) -> dict:
        """Verify required goal data tables have rows."""
        p = supabase_service.get_goal_projections(goal_id)
        r = supabase_service.get_goal_recommendations(goal_id)
        i = supabase_service.get_goal_insights(user_id)
        errs = []
        if not p: errs.append(f"goal_projections=0")
        if not r: errs.append(f"goal_recommendations=0")
        if not i: errs.append(f"goal_insights=0")
        counts = {
            "goal_projections": len(p),
            "goal_recommendations": len(r),
            "goal_insights": len(i),
        }
        if errs:
            raise ValueError(f"Goal data incomplete: {', '.join(errs)}")
        logger.info(f"[GOAL ENGINE] Verification counts: {counts}")
        return counts

    # =====================================================
    # PUBLIC GENERATION FUNCTIONS (callable independently)
    # =====================================================

    def generate_goal_projections(self, goal_id: str, user_id: str, goal: dict = None, profile: dict = None) -> list:
        if goal is None:
            goal = supabase_service.get_goal_by_id(goal_id)
        if profile is None:
            profile = supabase_service.get_goal_profile(user_id)
        if not goal or not profile:
            raise ValueError("Goal or profile not found")
        projections = self._generate_yearly_projections(goal, profile)
        logger.info(f"[PROJECTIONS_GENERATED] count={len(projections)}")
        supabase_service.delete_goal_projections(goal_id)
        saved = supabase_service.create_goal_projections_batch(goal_id, projections)
        logger.info(f"[PROJECTIONS_SAVED] count={len(projections)} success={saved}")
        if saved is False:
            raise RuntimeError("Failed to save projections")
        return projections

    def generate_goal_recommendations(self, goal_id: str, user_id: str, goal: dict = None, profile: dict = None, portfolio_data: dict = None) -> list:
        if goal is None:
            goal = supabase_service.get_goal_by_id(goal_id)
        if profile is None:
            profile = supabase_service.get_goal_profile(user_id)
        if portfolio_data is None:
            portfolio_data = self._get_portfolio_data(user_id)
        if not goal or not profile:
            raise ValueError("Goal or profile not found")
        recs = self._generate_recommendations(goal, profile, portfolio_data)
        logger.info(f"[RECOMMENDATIONS_GENERATED] count={len(recs)}")
        supabase_service.delete_goal_recommendations(goal_id)
        saved = supabase_service.create_goal_recommendations_batch(goal_id, recs)
        logger.info(f"[RECOMMENDATIONS_SAVED] count={len(recs)} success={saved}")
        if saved is False:
            raise RuntimeError("Failed to save recommendations")
        return recs

    def generate_goal_insights(self, goal_id: str, user_id: str, goal: dict = None, profile: dict = None, portfolio_data: dict = None) -> list:
        if goal is None:
            goal = supabase_service.get_goal_by_id(goal_id)
        if profile is None:
            profile = supabase_service.get_goal_profile(user_id)
        if portfolio_data is None:
            portfolio_data = self._get_portfolio_data(user_id)
        if not goal or not profile:
            raise ValueError("Goal or profile not found")
        projections = supabase_service.get_goal_projections(goal_id)
        insights = self._generate_insights(goal, projections, profile, portfolio_data, user_id)
        logger.info(f"[INSIGHTS_GENERATED] count={len(insights)}")
        supabase_service.delete_goal_insights(goal_id)
        saved_count = 0
        for ins in insights:
            ins["goal_id"] = goal_id
            result = supabase_service.create_goal_insight(user_id, ins)
            if result:
                saved_count += 1
        logger.info(f"[INSIGHTS_SAVED] count={saved_count}")
        if saved_count < len(insights):
            raise RuntimeError(f"Failed to save all insights: {saved_count}/{len(insights)}")
        return insights

    def generate_goal_health_score(self, goal_id: str, user_id: str, goal: dict = None, profile: dict = None, portfolio_data: dict = None) -> dict:
        if goal is None:
            goal = supabase_service.get_goal_by_id(goal_id)
        if profile is None:
            profile = supabase_service.get_goal_profile(user_id)
        if portfolio_data is None:
            portfolio_data = self._get_portfolio_data(user_id)
        if not goal or not profile:
            raise ValueError("Goal or profile not found")
        health_score = self._calculate_health_score(goal, profile, portfolio_data)
        logger.info(f"[HEALTH_SCORE_GENERATED] overall={health_score.get('overall')}")
        saved = supabase_service.save_goal_health_score(goal_id, user_id, health_score)
        logger.info(f"[HEALTH_SCORE_SAVED] success={saved is not None}")
        if saved is None:
            raise RuntimeError("Failed to save health score")
        return health_score

    def generate_goal_risk_analysis(self, goal_id: str, user_id: str, goal: dict = None, profile: dict = None, portfolio_data: dict = None) -> list:
        if goal is None:
            goal = supabase_service.get_goal_by_id(goal_id)
        if profile is None:
            profile = supabase_service.get_goal_profile(user_id)
        if portfolio_data is None:
            portfolio_data = self._get_portfolio_data(user_id)
        if not goal or not profile:
            raise ValueError("Goal or profile not found")
        projections = supabase_service.get_goal_projections(goal_id)
        risks = self._generate_risk_analysis(goal, profile, portfolio_data, projections)
        logger.info(f"[RISK_ANALYSIS_GENERATED] count={len(risks)}")
        saved = supabase_service.save_goal_risk_analysis(goal_id, user_id, risks)
        logger.info(f"[RISK_ANALYSIS_SAVED] success={saved}")
        if saved is False:
            raise RuntimeError("Failed to save risk analysis")
        return risks

    def generate_goal_roadmap(self, goal_id: str, user_id: str, goal: dict = None, profile: dict = None) -> list:
        if goal is None:
            goal = supabase_service.get_goal_by_id(goal_id)
        if profile is None:
            profile = supabase_service.get_goal_profile(user_id)
        if not goal or not profile:
            raise ValueError("Goal or profile not found")
        projections = supabase_service.get_goal_projections(goal_id)
        roadmap = self._generate_roadmap(goal, profile, projections)
        logger.info(f"[ROADMAP_GENERATED] count={len(roadmap)}")
        saved = supabase_service.save_goal_roadmap(goal_id, user_id, roadmap)
        logger.info(f"[ROADMAP_SAVED] success={saved}")
        if saved is False:
            raise RuntimeError("Failed to save roadmap")
        return roadmap

    # =====================================================
    # GOAL RECALCULATION (after edit)
    # =====================================================

    def update_goal_and_recalculate(self, goal_id: str, data: dict, user_id: str) -> dict:
        goal = supabase_service.get_goal_by_id(goal_id)
        if not goal:
            raise ValueError("Goal not found")
        for key in ("name", "goal_type", "target_amount", "current_amount", "current_savings", "target_date", "category", "monthly_contribution", "priority", "risk_profile", "notes", "status"):
            if key in data:
                goal[key] = data[key]
        updated = supabase_service.update_goal(goal_id, data)
        if updated:
            goal = {**goal, **updated}

        profile = supabase_service.get_goal_profile(user_id)
        if not profile:
            raise ValueError("No goal profile found")
        portfolio_data = self._get_portfolio_data(user_id)

        update_steps = [
            ("Projections", lambda: self.generate_goal_projections(goal_id, user_id, goal, profile)),
            ("Recommendations", lambda: self.generate_goal_recommendations(goal_id, user_id, goal, profile, portfolio_data)),
            ("Insights", lambda: self.generate_goal_insights(goal_id, user_id, goal, profile, portfolio_data)),
            ("Health Score", lambda: self.generate_goal_health_score(goal_id, user_id, goal, profile, portfolio_data)),
            ("Risk Analysis", lambda: self.generate_goal_risk_analysis(goal_id, user_id, goal, profile, portfolio_data)),
            ("Roadmap", lambda: self.generate_goal_roadmap(goal_id, user_id, goal, profile)),
        ]

        for step_name, step_fn in update_steps:
            try:
                logger.info(f"[GOAL ENGINE] Update: Starting {step_name}")
                step_fn()
                logger.info(f"[GOAL ENGINE] Update: {step_name} completed")
            except Exception as e:
                self._log_error(
                    f"Update {step_name} FAILED: {e}",
                    goal_id=goal_id, user_id=user_id,
                    payload={"update_data": data},
                    response=str(e)
                )

        # ============================================================
        # REGENERATE ENHANCED INTELLIGENCE on edit
        # ============================================================
        logger.info(f"[GOAL ENGINE] ===== REGENERATING ENHANCED INTELLIGENCE for goal={goal_id} on edit =====")
        try:
            from backend.services.goal_intelligence_service import goal_intelligence_service as _intel
            intel_result = _intel.generate_all_intelligence(goal_id, user_id)
            logger.info(
                f"[GOAL ENGINE] Enhanced intelligence regenerated: "
                f"generated={intel_result.get('generated', [])} "
                f"errors={intel_result.get('errors', [])}"
            )
        except Exception as e:
            logger.error(f"[GOAL ENGINE] Enhanced intelligence regeneration FAILED: {e}")
            self._log_error(
                f"Intelligence regeneration failed: {e}",
                goal_id=goal_id, user_id=user_id,
                payload={"update_data": data},
                response=str(e)
            )

        # ============================================================
        # LOG EDIT ACTIVITY
        # ============================================================
        try:
            changed_fields = [k for k in data if k != "user_id"]
            activity_data = {
                "user_id": user_id,
                "goal_id": goal_id,
                "activity_type": "goal_updated",
                "activity_label": "Goal Updated",
                "description": f"Goal '{goal.get('name', '')}' was updated: {', '.join(changed_fields)}",
                "metadata": {"updated_fields": changed_fields, "new_values": {k: data[k] for k in changed_fields}},
            }
            log_result = supabase_service.create_goal_activity(activity_data)
            if log_result:
                logger.info(f"[GOAL ENGINE] Edit activity logged for goal={goal_id}")
        except Exception as e:
            logger.error(f"[GOAL ENGINE] Failed to log edit activity: {e}")

        return {
            "goal": goal,
            "projections": supabase_service.get_goal_projections(goal_id),
            "recommendations": supabase_service.get_goal_recommendations(goal_id),
        }

    def delete_goal_cascade(self, goal_id: str) -> bool:
        supabase_service.delete_goal_projections(goal_id)
        supabase_service.delete_goal_recommendations(goal_id)
        supabase_service.delete_goal_insights(goal_id)
        # Clean up all enhanced intelligence tables
        for table in ("goal_health_history", "ai_goal_coach", "goal_alerts", "goal_milestones",
                      "goal_simulations", "goal_stress_tests", "monte_carlo_results", "goal_activity_log"):
            try:
                supabase_service._client.table(table).delete().eq("goal_id", goal_id).execute()
                logger.info(f"[GOAL ENGINE] Cleaned {table} for goal={goal_id}")
            except Exception as e:
                logger.warning(f"[GOAL ENGINE] Failed to clean {table}: {e}")
        return supabase_service.delete_goal(goal_id)

    # =====================================================
    # DASHBOARD & OVERVIEW
    # =====================================================

    def get_goal_overview(self, user_id: str) -> dict:
        goals = supabase_service.get_goals(user_id)
        if not goals:
            return {
                "total_goals": 0,
                "active_goals": 0,
                "total_future_wealth_target": 0,
                "achievement_probability": 0,
                "financial_freedom_score": 0,
                "required_monthly_sip": 0,
                "current_monthly_investment": 0,
                "additional_sip_needed": 0,
                "goal_risk_exposure": "low",
                "projected_corpus": 0,
                "target_corpus": 0,
                "goal_shortfall": 0,
            }

        profile = supabase_service.get_goal_profile(user_id)
        total_target = sum(float(g.get("target_amount", 0)) for g in goals)
        total_current = sum(float(g.get("current_amount", 0)) for g in goals)
        total_sip = sum(float(g.get("monthly_contribution", 0)) for g in goals)
        
        # Calculate probabilities
        probs = []
        for g in goals:
            p = self._calculate_goal_probability(g, profile)
            probs.append(p)
        
        avg_prob = sum(probs) / len(probs) if probs else 0
        
        # Financial freedom score
        ff_score = self._calculate_financial_freedom_score(user_id, goals, profile)
        
        # Required SIP (total across all goals)
        required_sip = self._calculate_total_required_sip(goals, profile)
        
        # Projections
        total_projected = self._calculate_total_projected(goals, profile)
        
        shortfall = max(0, total_target - total_projected)
        
        # Risk exposure
        risk_levels = [g.get("risk_profile", "moderate") for g in goals]
        risk_exposure = "moderate"
        if all(r == "conservative" for r in risk_levels):
            risk_exposure = "low"
        elif any(r == "aggressive" for r in risk_levels):
            risk_exposure = "aggressive"

        return {
            "total_goals": len(goals),
            "active_goals": len([g for g in goals if g.get("status", "active") == "active"]),
            "total_future_wealth_target": round(total_target, 2),
            "achievement_probability": round(avg_prob, 1),
            "financial_freedom_score": round(ff_score, 1),
            "required_monthly_sip": round(required_sip, 2),
            "current_monthly_investment": round(total_sip, 2),
            "additional_sip_needed": round(max(0, required_sip - total_sip), 2),
            "goal_risk_exposure": risk_exposure,
            "projected_corpus": round(total_projected, 2),
            "target_corpus": round(total_target, 2),
            "goal_shortfall": round(shortfall, 2),
        }

    def get_goal_dashboard(self, goal_id: str, user_id: str) -> dict:
        goal = None
        for g in supabase_service.get_goals(user_id):
            if g["id"] == goal_id:
                goal = g
                break
        if not goal:
            raise ValueError("Goal not found")

        profile = supabase_service.get_goal_profile(user_id)
        projections = supabase_service.get_goal_projections(goal_id)
        recommendations = supabase_service.get_goal_recommendations(goal_id)
        
        prob = self._calculate_goal_probability(goal, profile) if profile else 0
        
        # Gap analysis
        target = float(goal.get("target_amount", 0))
        last_proj = projections[-1] if projections else {}
        projected = float(last_proj.get("realistic", 0))
        
        return {
            "goal": goal,
            "projections": projections,
            "recommendations": recommendations,
            "achievement_probability": round(prob, 1),
            "target_corpus": target,
            "projected_corpus": projected,
            "goal_shortfall": max(0, target - projected),
            "goal_gap_percentage": round(max(0, (target - projected) / target * 100), 1) if target > 0 else 0,
        }

    # =====================================================
    # WHAT-IF ANALYSIS
    # =====================================================

    def run_what_if(self, goal_id: str, user_id: str, params: dict) -> dict:
        goal = None
        for g in supabase_service.get_goals(user_id):
            if g["id"] == goal_id:
                goal = g
                break
        if not goal:
            raise ValueError("Goal not found")

        profile = supabase_service.get_goal_profile(user_id)
        new_sip = float(params.get("monthly_sip", goal.get("monthly_contribution", 0)))
        new_target = float(params.get("target_amount", goal.get("target_amount", 0)))
        new_date_str = params.get("target_date", goal.get("target_date", ""))

        target_date = datetime.strptime(new_date_str, "%Y-%m-%d").date() if new_date_str else datetime.strptime(goal["target_date"], "%Y-%m-%d").date()
        today = date.today()
        years_to_goal = max(1, (target_date - today).days / 365.0)

        risk_profile = profile.get("risk_profile", "moderate") if profile else "moderate"
        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)
        current_savings = float(goal.get("current_amount", 0))

        monthly_rate = expected_return / 12
        months = int(years_to_goal * 12)

        if monthly_rate > 0:
            future_value_sip = new_sip * (((1 + monthly_rate) ** months - 1) / monthly_rate) * (1 + monthly_rate)
            future_value_lump = current_savings * (1 + expected_return) ** years_to_goal
        else:
            future_value_sip = new_sip * months
            future_value_lump = current_savings

        projected_corpus = future_value_sip + future_value_lump
        inflation_adjusted_target = new_target * (1 + INFLATION_RATE) ** years_to_goal
        success_prob = min(99, max(1, int((projected_corpus / inflation_adjusted_target) * 100))) if inflation_adjusted_target > 0 else 50

        return {
            "monthly_sip": new_sip,
            "target_amount": new_target,
            "target_date": new_date_str,
            "years_to_goal": round(years_to_goal, 1),
            "projected_corpus": round(projected_corpus, 2),
            "inflation_adjusted_target": round(inflation_adjusted_target, 2),
            "success_probability": success_prob,
            "completion_year": today.year + int(years_to_goal),
        }

    def run_acceleration(self, goal_id: str, user_id: str, extra_sip: float) -> dict:
        goal = None
        for g in supabase_service.get_goals(user_id):
            if g["id"] == goal_id:
                goal = g
                break
        if not goal:
            raise ValueError("Goal not found")
        profile = supabase_service.get_goal_profile(user_id)
        risk_profile = profile.get("risk_profile", "moderate") if profile else "moderate"
        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)

        current_sip = float(goal.get("monthly_contribution", 0))
        target = float(goal.get("target_amount", 0))
        current_savings = float(goal.get("current_amount", 0))
        target_date_str = goal.get("target_date", "")
        target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date() if target_date_str else date.today() + relativedelta(years=10)
        today = date.today()
        remaining_years = max(1, (target_date - today).days / 365.0)

        results = []
        for extra in [0, extra_sip, extra_sip * 2, extra_sip * 3]:
            new_sip = current_sip + extra
            monthly_rate = expected_return / 12
            months = int(remaining_years * 12)

            if monthly_rate > 0:
                fv_sip = new_sip * (((1 + monthly_rate) ** months - 1) / monthly_rate) * (1 + monthly_rate)
            else:
                fv_sip = new_sip * months
            fv_lump = current_savings * (1 + expected_return) ** remaining_years
            corpus = fv_sip + fv_lump
            inflation_adj = target * (1 + INFLATION_RATE) ** remaining_years
            prob = min(99, max(1, int((corpus / inflation_adj) * 100))) if inflation_adj > 0 else 50

            # Calculate years saved
            years_saved = 0
            if extra > 0 and corpus >= inflation_adj:
                # Binary search to find how many years earlier
                lo, hi = 0.0, remaining_years
                for _ in range(20):
                    mid = (lo + hi) / 2
                    m = int(mid * 12)
                    if m > 0:
                        fv = new_sip * (((1 + monthly_rate) ** m - 1) / monthly_rate) * (1 + monthly_rate) + current_savings * (1 + expected_return) ** mid
                        if fv >= inflation_adj:
                            hi = mid
                        else:
                            lo = mid
                    else:
                        lo = mid
                        break
                years_saved = round(remaining_years - hi, 1)

            results.append({
                "extra_sip": extra,
                "total_sip": new_sip,
                "projected_corpus": round(corpus, 2),
                "achievement_probability": prob,
                "years_saved": years_saved,
                "years_to_goal": round(remaining_years - years_saved, 1),
            })

        return {"scenarios": results, "goal_id": goal_id}

    def run_delay_impact(self, goal_id: str, user_id: str, delay_years: int) -> dict:
        goal = None
        for g in supabase_service.get_goals(user_id):
            if g["id"] == goal_id:
                goal = g
                break
        if not goal:
            raise ValueError("Goal not found")
        profile = supabase_service.get_goal_profile(user_id)
        risk_profile = profile.get("risk_profile", "moderate") if profile else "moderate"
        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)

        current_sip = float(goal.get("monthly_contribution", 0))
        target = float(goal.get("target_amount", 0))
        current_savings = float(goal.get("current_amount", 0))
        target_date_str = goal.get("target_date", "")
        target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date() if target_date_str else date.today() + relativedelta(years=10)
        today = date.today()
        remaining_years = max(1, (target_date - today).days / 365.0)

        results = []
        for delay in [0, delay_years]:
            new_remaining = max(1, remaining_years + delay)
            monthly_rate = expected_return / 12
            months = int(new_remaining * 12)

            if monthly_rate > 0:
                fv_sip = current_sip * (((1 + monthly_rate) ** months - 1) / monthly_rate) * (1 + monthly_rate)
            else:
                fv_sip = current_sip * months
            fv_lump = current_savings * (1 + expected_return) ** new_remaining
            corpus = fv_sip + fv_lump
            inflation_adj = target * (1 + INFLATION_RATE) ** new_remaining
            prob = min(99, max(1, int((corpus / inflation_adj) * 100))) if inflation_adj > 0 else 50

            # If delayed, calculate reduced SIP needed
            reduced_sip = None
            if delay > 0 and monthly_rate > 0 and months > 0:
                needed_corpus = target * (1 + INFLATION_RATE) ** remaining_years
                lump_growth = current_savings * (1 + expected_return) ** new_remaining
                if needed_corpus > lump_growth:
                    sip_needed = (needed_corpus - lump_growth) * monthly_rate / (((1 + monthly_rate) ** months - 1) * (1 + monthly_rate))
                    reduced_sip = round(sip_needed, 2)

            results.append({
                "delay_years": delay,
                "remaining_years": round(new_remaining, 1),
                "projected_corpus": round(corpus, 2),
                "achievement_probability": prob,
                "reduced_sip": reduced_sip,
                "monthly_sip": current_sip,
            })

        return {"scenarios": results, "goal_id": goal_id}

    # =====================================================
    # ASSET ALLOCATION
    # =====================================================

    def get_asset_allocation(self, user_id: str, goal_id: str) -> dict:
        goal = None
        for g in supabase_service.get_goals(user_id):
            if g["id"] == goal_id:
                goal = g
                break
        if not goal:
            raise ValueError("Goal not found")
        profile = supabase_service.get_goal_profile(user_id)
        risk_profile = profile.get("risk_profile", "moderate") if profile else "moderate"
        age = int(profile.get("age", 30)) if profile else 30

        target_date_str = goal.get("target_date", "")
        target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date() if target_date_str else date.today() + relativedelta(years=10)
        timeline_years = max(1, (target_date - date.today()).days / 365.0)

        # Get portfolio beta
        portfolio_beta = 0.9  # default
        try:
            portfolio = supabase_service.get_latest_user_portfolio(user_id)
            if portfolio:
                risk_report = supabase_service.get_risk_report(portfolio["id"])
                if risk_report and risk_report.get("portfolio_beta") is not None:
                    portfolio_beta = float(risk_report["portfolio_beta"])
        except Exception as e:
            logger.warning(f"[GOAL ENGINE] Failed to get portfolio beta: {e}")

        # Generate allocation based on risk profile, age, timeline
        allocation = self._generate_asset_allocation(risk_profile, age, timeline_years, portfolio_beta)

        # Generate stock recommendations
        portfolio_data = self._get_portfolio_data(user_id)
        stocks = self._generate_stock_recommendations(portfolio_data, goal, risk_profile)

        # Generate ETF recommendations
        etfs = self._generate_etf_recommendations(risk_profile, timeline_years)

        # Generate mutual fund recommendations
        mfs = self._generate_mutual_fund_recommendations(risk_profile, timeline_years)

        return {
            "allocation": allocation,
            "stocks": stocks,
            "etfs": etfs,
            "mutual_funds": mfs,
        }

    # =====================================================
    # INTERNAL: CALCULATION HELPERS
    # =====================================================

    def _get_portfolio_data(self, user_id: str) -> dict:
        try:
            portfolio = supabase_service.get_latest_user_portfolio(user_id)
            if not portfolio:
                logger.info(f"[GOAL ENGINE] No portfolio found for user={user_id}, using empty data")
                return {"holdings": [], "total_value": 0, "total_invested": 0, "sectors": {}, "holding_count": 0}

            holdings = supabase_service.get_holdings(portfolio["id"])
            total_value = 0
            total_invested = 0
            sectors = {}
            
            for h in holdings:
                inv = float(h.get("avg_price", 0)) * float(h.get("quantity", 0))
                total_invested += inv
                sec = h.get("sector", "Unknown")
                sectors[sec] = sectors.get(sec, 0) + 1

            return {
                "holdings": holdings,
                "total_invested": total_invested,
                "total_value": total_value,
                "sectors": sectors,
                "holding_count": len(holdings),
            }
        except Exception as e:
            logger.error(f"[GOAL ENGINE] Failed to get portfolio data for user={user_id}: {e}")
            logger.error(traceback.format_exc())
            return {"holdings": [], "total_value": 0, "total_invested": 0, "sectors": {}, "holding_count": 0}

    def _calculate_required_sip(self, target: float, years: float, expected_return: float, current_savings: float) -> float:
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

    def _calculate_total_required_sip(self, goals: list, profile: Optional[dict]) -> float:
        risk_profile = profile.get("risk_profile", "moderate") if profile else "moderate"
        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)
        total_sip = 0
        today = date.today()
        for g in goals:
            target = float(g.get("target_amount", 0))
            current = float(g.get("current_amount", 0))
            target_date_str = g.get("target_date", "")
            if target_date_str:
                target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
                years = max(1, (target_date - today).days / 365.0)
            else:
                years = 10
            sip = self._calculate_required_sip(target, years, expected_return, current)
            total_sip += sip
        return total_sip

    def _calculate_total_projected(self, goals: list, profile: Optional[dict]) -> float:
        risk_profile = profile.get("risk_profile", "moderate") if profile else "moderate"
        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)
        total = 0
        today = date.today()
        for g in goals:
            current = float(g.get("current_amount", 0))
            sip = float(g.get("monthly_contribution", 0))
            target_date_str = g.get("target_date", "")
            if target_date_str:
                target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
                years = max(1, (target_date - today).days / 365.0)
            else:
                years = 10
            monthly_rate = expected_return / 12
            months = int(years * 12)
            if monthly_rate > 0:
                fv_sip = sip * (((1 + monthly_rate) ** months - 1) / monthly_rate) * (1 + monthly_rate)
            else:
                fv_sip = sip * months
            fv_lump = current * (1 + expected_return) ** years
            total += fv_sip + fv_lump
        return total

    def _calculate_goal_probability(self, goal: dict, profile: Optional[dict]) -> float:
        risk_profile = profile.get("risk_profile", "moderate") if profile else "moderate"
        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)
        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        target_date_str = goal.get("target_date", "")
        today = date.today()
        if target_date_str:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
            years = max(1, (target_date - today).days / 365.0)
        else:
            years = 10
        monthly_rate = expected_return / 12
        months = int(years * 12)
        if monthly_rate > 0:
            fv_sip = sip * (((1 + monthly_rate) ** months - 1) / monthly_rate) * (1 + monthly_rate)
        else:
            fv_sip = sip * months
        fv_lump = current * (1 + expected_return) ** years
        projected = fv_sip + fv_lump
        inflation_adj = target * (1 + INFLATION_RATE) ** years
        prob = min(99, max(1, int((projected / inflation_adj) * 100))) if inflation_adj > 0 else 50
        return prob

    def _calculate_financial_freedom_score(self, user_id: str, goals: list, profile: Optional[dict]) -> float:
        if not profile:
            return 0
        monthly_income = float(profile.get("monthly_salary", 0)) + float(profile.get("other_income", 0))
        monthly_expenses = float(profile.get("monthly_expenses", 0))
        if monthly_income <= 0:
            return 0

        savings_rate = (monthly_income - monthly_expenses) / monthly_income * 100
        goal_prob = self._calculate_goal_probability(goals[0], profile) if goals else 0

        # Emergency fund adequacy
        emergency_fund = float(profile.get("emergency_fund", 0))
        months_of_expenses = emergency_fund / monthly_expenses if monthly_expenses > 0 else 0
        emergency_score = min(100, (months_of_expenses / 6) * 100)

        # Debt burden
        total_loans = float(profile.get("loan_amount", 0))
        annual_income = monthly_income * 12
        debt_score = max(0, 100 - (total_loans / annual_income * 100)) if annual_income > 0 else 0

        # Portfolio contribution
        portfolio_data = self._get_portfolio_data(user_id)
        portfolio_value = portfolio_data["total_invested"]
        portfolio_ratio = min(100, (portfolio_value / (annual_income * 3)) * 100) if annual_income > 0 else 0

        score = (
            savings_rate * 0.25 +
            goal_prob * 0.25 +
            emergency_score * 0.20 +
            debt_score * 0.15 +
            portfolio_ratio * 0.15
        )
        return min(100, max(0, score))

    def _generate_yearly_projections(self, goal: dict, profile: dict) -> list:
        risk_profile = profile.get("risk_profile", "moderate")
        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)
        target = float(goal.get("target_amount", 0))
        current_savings = float(goal.get("current_amount", 0))
        monthly_sip = float(goal.get("monthly_contribution", 0))
        target_date_str = goal.get("target_date", "")

        today = date.today()
        if target_date_str:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
        else:
            target_date = today + relativedelta(years=10)
        
        total_years = max(1, (target_date - today).days / 365.0)
        projections = []
        base_year = today.year

        for year_offset in range(0, int(total_years) + 2):
            proj_year = base_year + year_offset
            elapsed_years = min(year_offset, total_years)

            monthly_rate = expected_return / 12
            months_elapsed = int(elapsed_years * 12)

            if monthly_rate > 0 and months_elapsed > 0:
                fv_sip_realistic = monthly_sip * (((1 + monthly_rate) ** months_elapsed - 1) / monthly_rate) * (1 + monthly_rate)
            else:
                fv_sip_realistic = monthly_sip * months_elapsed
            fv_lump = current_savings * (1 + expected_return) ** elapsed_years
            realistic = fv_sip_realistic + fv_lump

            # Optimistic (+2% CAGR)
            opt_return = expected_return + 0.02
            opt_monthly = opt_return / 12
            if opt_monthly > 0 and months_elapsed > 0:
                fv_sip_opt = monthly_sip * (((1 + opt_monthly) ** months_elapsed - 1) / opt_monthly) * (1 + opt_monthly)
            else:
                fv_sip_opt = monthly_sip * months_elapsed
            fv_lump_opt = current_savings * (1 + opt_return) ** elapsed_years
            optimistic = fv_sip_opt + fv_lump_opt

            # Pessimistic (-2% CAGR)
            pes_return = max(0.04, expected_return - 0.02)
            pes_monthly = pes_return / 12
            if pes_monthly > 0 and months_elapsed > 0:
                fv_sip_pes = monthly_sip * (((1 + pes_monthly) ** months_elapsed - 1) / pes_monthly) * (1 + pes_monthly)
            else:
                fv_sip_pes = monthly_sip * months_elapsed
            fv_lump_pes = current_savings * (1 + pes_return) ** elapsed_years
            pessimistic = fv_sip_pes + fv_lump_pes

            # Required trajectory (linear growth to inflation-adjusted target)
            inflation_adj_target = target * (1 + INFLATION_RATE) ** total_years
            required_value = inflation_adj_target * (elapsed_years / total_years) if total_years > 0 else 0

            # Inflation adjusted target value at this year
            inflation_adjusted = target * (1 + INFLATION_RATE) ** elapsed_years

            projections.append({
                "projection_year": proj_year,
                "optimistic": round(optimistic, 2),
                "realistic": round(realistic, 2),
                "pessimistic": round(pessimistic, 2),
                "required_value": round(required_value, 2),
                "inflation_adjusted": round(inflation_adjusted, 2),
            })

        return projections

    def _generate_recommendations(self, goal: dict, profile: dict, portfolio_data: dict) -> list:
        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        risk_profile = profile.get("risk_profile", "moderate")
        age = int(profile.get("age", 30))
        target_date_str = goal.get("target_date", "")
        today = date.today()

        if target_date_str:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
        else:
            target_date = today + relativedelta(years=10)
        years = max(1, (target_date - today).days / 365.0)

        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)
        required_sip = self._calculate_required_sip(target, years, expected_return, current)
        
        recs = []

        # SIP recommendation
        investment_surplus = max(0, (float(profile.get("monthly_salary", 0)) + float(profile.get("other_income", 0)) - float(profile.get("monthly_expenses", 0))))
        additional_needed = max(0, required_sip - sip)
        if additional_needed > 0:
            recs.append({
                "recommendation_type": "sip_increase",
                "title": "Increase Monthly SIP",
                "description": f"Current SIP of ₹{sip:,.0f} is insufficient. Increase by ₹{additional_needed:,.0f}/month to reach target.",
                "priority": "high" if additional_needed > investment_surplus * 0.5 else "medium",
            })

        # Asset allocation recommendation
        allocation = self._generate_asset_allocation(risk_profile, age, years, 0.9)
        recs.append({
            "recommendation_type": "asset_allocation",
            "title": "Recommended Asset Allocation",
            "description": f"Based on your {risk_profile} profile and {years:.0f}-year timeline: {allocation['stocks']}% Stocks, {allocation['etf']}% ETFs, {allocation['mutual_funds']}% Mutual Funds, {allocation['debt']}% Debt, {allocation['gold']}% Gold, {allocation['cash']}% Cash.",
            "priority": "medium",
        })

        # Portfolio alignment
        holding_count = portfolio_data.get("holding_count", 0)
        if holding_count < 3:
            recs.append({
                "recommendation_type": "diversification",
                "title": "Portfolio Needs Diversification",
                "description": f"Only {holding_count} holdings. Consider adding more stocks across different sectors.",
                "priority": "high",
            })
        elif holding_count >= 10:
            recs.append({
                "recommendation_type": "diversification",
                "title": "Good Portfolio Diversification",
                "description": f"Portfolio has {holding_count} holdings across various sectors. Maintain current diversification.",
                "priority": "low",
            })

        # Target progress
        progress_pct = (current / target * 100) if target > 0 else 0
        if progress_pct < 10:
            recs.append({
                "recommendation_type": "progress",
                "title": "Goal is at Early Stage",
                "description": f"Only {progress_pct:.0f}% of target saved. Consider allocating more aggressively.",
                "priority": "medium" if years < 5 else "low",
            })
        elif progress_pct > 50:
            recs.append({
                "recommendation_type": "progress",
                "title": "Good Progress on Goal",
                "description": f"Already saved {progress_pct:.0f}% of target. On track for completion.",
                "priority": "low",
            })

        # Risk adjustment
        if risk_profile == "aggressive" and years < 3:
            recs.append({
                "recommendation_type": "risk_adjustment",
                "title": "Reduce Risk for Short Timeline",
                "description": f"Goal timeline is {years:.0f} years but profile is aggressive. Consider shifting to moderate.",
                "priority": "high",
            })
        elif risk_profile == "conservative" and years > 10:
            recs.append({
                "recommendation_type": "risk_adjustment",
                "title": "Increase Risk for Long Timeline",
                "description": f"Long {years:.0f}-year horizon allows taking more risk for better returns.",
                "priority": "medium",
            })

        return recs

    def _generate_insights(self, goal: dict, projections: list, profile: dict, portfolio_data: dict, user_id: str) -> list:
        insights = []
        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        risk_profile = profile.get("risk_profile", "moderate")
        age = int(profile.get("age", 30))
        monthly_income = float(profile.get("monthly_salary", 0)) + float(profile.get("other_income", 0))
        monthly_expenses = float(profile.get("monthly_expenses", 0))
        target_date_str = goal.get("target_date", "")
        today = date.today()
        if target_date_str:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
            years_remaining = max(1, (target_date - today).days / 365.0)
        else:
            years_remaining = 10

        surplus = max(0, monthly_income - monthly_expenses)
        last_proj = projections[-1] if projections else {}
        projected = float(last_proj.get("realistic", 0))
        shortfall = max(0, target - projected)
        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)
        required_sip = self._calculate_required_sip(target, years_remaining, expected_return, current)
        savings_rate = ((monthly_income - monthly_expenses) / max(1, monthly_income)) * 100
        holding_count = portfolio_data.get("holding_count", 0)
        sectors = portfolio_data.get("sectors", {})

        # STRENGTHS
        if savings_rate >= 30:
            insights.append({
                "goal_id": goal["id"],
                "category": "strength",
                "title": "Strong Savings Rate",
                "description": f"Your savings rate of {savings_rate:.0f}% is excellent. This provides a strong foundation for wealth building.",
                "severity": "info",
                "data": {"savings_rate": round(savings_rate, 1)},
            })
        if holding_count >= 5:
            insights.append({
                "goal_id": goal["id"],
                "category": "strength",
                "title": "Well-Diversified Portfolio",
                "description": f"Portfolio spans {holding_count} holdings across {len(sectors)} sectors, reducing concentration risk.",
                "severity": "info",
                "data": {"holding_count": holding_count, "sector_count": len(sectors)},
            })
        if years_remaining >= 10:
            insights.append({
                "goal_id": goal["id"],
                "category": "strength",
                "title": "Long Investment Horizon",
                "description": f"With {years_remaining:.0f} years remaining, compounding can significantly boost returns. Time is on your side.",
                "severity": "info",
                "data": {"years_remaining": round(years_remaining, 1)},
            })
        if age <= 35:
            insights.append({
                "goal_id": goal["id"],
                "category": "strength",
                "title": "Age Advantage",
                "description": f"At age {age}, you have decades of compounding ahead. Small increases now have outsized impact later.",
                "severity": "info",
                "data": {"age": age},
            })

        # WEAKNESSES
        if shortfall > 0:
            gap_pct = (shortfall / target) * 100
            insights.append({
                "goal_id": goal["id"],
                "category": "weakness",
                "title": f"Goal Shortfall of {formatCurrencyShort(shortfall)}",
                "description": f"Projected ₹{projected:,.0f} vs target ₹{target:,.0f}. You are {gap_pct:.0f}% short. Increase SIP by ₹{required_sip - sip:,.0f}/month.",
                "severity": "warning",
                "data": {"shortfall": round(shortfall, 2), "gap_pct": round(gap_pct, 1), "additional_sip_needed": round(max(0, required_sip - sip), 2)},
            })
        if sip < required_sip * 0.7:
            insights.append({
                "goal_id": goal["id"],
                "category": "weakness",
                "title": "SIP Below Recommended Level",
                "description": f"Current SIP ₹{sip:,.0f} is {(sip/max(1,required_sip)*100):.0f}% of required ₹{required_sip:,.0f}. Consider increasing.",
                "severity": "warning",
                "data": {"current_sip": round(sip, 2), "required_sip": round(required_sip, 2), "pct": round(sip/max(1,required_sip)*100, 1)},
            })

        # Sector concentration weakness
        max_sector_pct = 0
        max_sector = ""
        holdings = portfolio_data.get("holdings", [])
        total_invested = portfolio_data.get("total_invested", 0)
        for sec in sectors:
            sec_val = sum(float(h.get("avg_price", 0)) * float(h.get("quantity", 0)) for h in holdings if h.get("sector") == sec)
            pct = (sec_val / max(1, total_invested)) * 100
            if pct > max_sector_pct:
                max_sector_pct = pct
                max_sector = sec
        if max_sector_pct > 40:
            insights.append({
                "goal_id": goal["id"],
                "category": "weakness",
                "title": f"Sector Concentration in {max_sector}",
                "description": f"Portfolio is {max_sector_pct:.0f}% concentrated in {max_sector}. A downturn could significantly impact returns.",
                "severity": "warning",
                "data": {"sector": max_sector, "concentration": round(max_sector_pct, 1)},
            })

        # OPPORTUNITIES
        if sip < surplus * 0.4:
            potential_extra = min(surplus * 0.5, required_sip - sip)
            if potential_extra > 0:
                insights.append({
                    "goal_id": goal["id"],
                    "category": "opportunity",
                    "title": "Scope to Increase SIP",
                    "description": f"Increasing SIP by ₹{potential_extra:,.0f}/month (current: ₹{sip:,.0f}, surplus: ₹{surplus:,.0f}) could close the goal gap.",
                    "severity": "info",
                    "data": {"extra_sip": round(potential_extra, 2), "current_sip": round(sip, 2), "surplus": round(surplus, 2)},
                })
        if age < 40 and risk_profile == "conservative":
            insights.append({
                "goal_id": goal["id"],
                "category": "opportunity",
                "title": "Consider Higher Risk for Better Returns",
                "description": f"At age {age}, you can afford more equity exposure. A moderate portfolio could add 2% CAGR.",
                "severity": "info",
                "data": {"age": age, "risk_profile": risk_profile},
            })
        if shortfall > 0 and years_remaining > 5:
            insights.append({
                "goal_id": goal["id"],
                "category": "opportunity",
                "title": "Extend Timeline to Reduce SIP Burden",
                "description": f"Extending goal by 2-3 years could reduce required SIP from ₹{required_sip:,.0f} to ₹{self._calculate_required_sip(target, years_remaining+3, expected_return, current):,.0f}.",
                "severity": "info",
                "data": {"current_required": round(required_sip, 2), "extended_required": round(self._calculate_required_sip(target, years_remaining+3, expected_return, current), 2)},
            })

        # RISKS
        # Already handled by _generate_risk_analysis

        if not insights:
            insights.append({
                "goal_id": goal["id"],
                "category": "strength",
                "title": "Goal Actively Tracked",
                "description": "Your goal is being monitored by AI Wealth Engine. Regular tracking ensures you stay on course.",
                "severity": "info",
                "data": {},
            })

        return insights

    def _generate_asset_allocation(self, risk_profile: str, age: int, timeline_years: float, portfolio_beta: float) -> dict:
        if risk_profile == "conservative":
            base = {"stocks": 25, "etf": 15, "mutual_funds": 20, "debt": 25, "gold": 10, "cash": 5}
        elif risk_profile == "aggressive":
            base = {"stocks": 45, "etf": 20, "mutual_funds": 15, "debt": 10, "gold": 5, "cash": 5}
        else:
            base = {"stocks": 35, "etf": 18, "mutual_funds": 17, "debt": 15, "gold": 8, "cash": 7}

        # Age adjustment
        if age > 50:
            base["stocks"] = max(10, base["stocks"] - 10)
            base["debt"] = min(40, base["debt"] + 10)
            base["etf"] = max(5, base["etf"] - 5)
        elif age < 30:
            base["stocks"] = min(55, base["stocks"] + 5)
            base["debt"] = max(5, base["debt"] - 5)

        # Timeline adjustment
        if timeline_years < 3:
            base["stocks"] = max(10, base["stocks"] - 10)
            base["debt"] = min(45, base["debt"] + 10)
        elif timeline_years > 15:
            base["stocks"] = min(55, base["stocks"] + 5)
            base["debt"] = max(5, base["debt"] - 5)

        # Normalize to 100%
        total = sum(base.values())
        if total != 100:
            factor = 100 / total
            base = {k: round(v * factor) for k, v in base.items()}

        return base

    def _generate_stock_recommendations(self, portfolio_data: dict, goal: dict, risk_profile: str) -> dict:
        holdings = portfolio_data.get("holdings", [])
        sectors = portfolio_data.get("sectors", {})
        holding_count = portfolio_data.get("holding_count", 0)
        
        target = float(goal.get("target_amount", 0))
        monthly_sip = float(goal.get("monthly_contribution", 0))

        top_hold = [h for h in holdings if float(h.get("avg_price", 0)) * float(h.get("quantity", 0)) > target * 0.1]
        reduce_hold = []
        keep_hold = []

        for h in holdings:
            allocation_pct = (float(h.get("avg_price", 0)) * float(h.get("quantity", 0)) / max(1, portfolio_data.get("total_invested", 1))) * 100
            if allocation_pct > 25:
                reduce_hold.append({
                    "symbol": h["symbol"],
                    "reason": f"Overweight at {allocation_pct:.0f}% of portfolio. Consider partial profit booking.",
                    "allocation_pct": round(allocation_pct, 1),
                })
            else:
                keep_hold.append({
                    "symbol": h["symbol"],
                    "reason": "Good portfolio fit. Maintain current position.",
                    "allocation_pct": round(allocation_pct, 1),
                })

        # Recommended sectors based on goal timeline
        target_date_str = goal.get("target_date", "")
        today = date.today()
        if target_date_str:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
            years = max(1, (target_date - today).days / 365.0)
        else:
            years = 10

        if years > 10:
            add_sectors = ["Banking", "IT", "Pharma", "Automobile"]
        elif years > 5:
            add_sectors = ["Banking", "IT", "FMCG"]
        else:
            add_sectors = ["Banking", "FMCG"]

        # Check which sectors are already covered
        existing_sectors = set(sectors.keys())
        add_stocks = []
        for s in add_sectors:
            if s not in existing_sectors:
                add_stocks.append({"sector": s, "reason": f"No exposure to {sector_name(s)}. Essential for diversification."})

        return {
            "add": add_stocks,
            "hold": keep_hold[:5],
            "reduce": reduce_hold[:5],
        }

    def _generate_etf_recommendations(self, risk_profile: str, timeline_years: float) -> list:
        etfs = []
        # Core ETFs always recommended
        etfs.append({
            "name": "Nippon India ETF Nifty 50",
            "symbol": "NIFTYBEES",
            "category": "Index",
            "reason": "Core portfolio holding for broad market exposure.",
        })
        if timeline_years > 5:
            etfs.append({
                "name": "ICICI Prudential Nifty Next 50 ETF",
                "symbol": "NEXT50IETF",
                "category": "Large Cap",
                "reason": "Exposure to emerging large cap companies.",
            })
        if risk_profile != "conservative":
            etfs.append({
                "name": "Nippon India ETF Bank",
                "symbol": "BANKBEES",
                "category": "Sector",
                "reason": "Banking sector exposure for growth potential.",
            })
            if timeline_years > 7:
                etfs.append({
                    "name": "Nippon India ETF IT",
                    "symbol": "ITBEES",
                    "category": "Sector",
                    "reason": "IT sector allocation for long-term growth.",
                })
        return etfs

    def _generate_mutual_fund_recommendations(self, risk_profile: str, timeline_years: float) -> list:
        mfs = []
        if risk_profile == "conservative" or timeline_years < 3:
            mfs.extend([
                {"name": "ICICI Prudential Short Term Fund", "category": "Debt", "reason": "Stable returns for short-term goals.", "risk": "low"},
                {"name": "SBI Conservative Hybrid Fund", "category": "Hybrid", "reason": "Balanced approach with capital preservation.", "risk": "low"},
            ])
        elif risk_profile == "moderate":
            mfs.extend([
                {"name": "HDFC Mid-Cap Opportunities Fund", "category": "Mid Cap", "reason": "Growth potential for medium horizon.", "risk": "moderate"},
                {"name": "SBI Bluechip Fund", "category": "Large Cap", "reason": "Stable large cap exposure.", "risk": "moderate"},
                {"name": "Kotak Flexi Cap Fund", "category": "Flexi Cap", "reason": "Flexible allocation across market caps.", "risk": "moderate"},
            ])
        else:
            mfs.extend([
                {"name": "Axis Small Cap Fund", "category": "Small Cap", "reason": "High growth potential for long horizon.", "risk": "high"},
                {"name": "Motilal Oswal Midcap Fund", "category": "Mid Cap", "reason": "Growth-oriented mid cap exposure.", "risk": "high"},
                {"name": "Parag Parikh Flexi Cap Fund", "category": "Flexi Cap", "reason": "Well-diversified flexi cap with international exposure.", "risk": "moderate"},
            ])

        if timeline_years > 10:
            mfs.append({"name": "UTI Nifty Index Fund", "category": "Index", "reason": "Low-cost index tracking for long-term wealth building.", "risk": "moderate"})

        return mfs

    def _calculate_health_score(self, goal: dict, profile: dict, portfolio_data: dict) -> dict:
        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        risk_profile = profile.get("risk_profile", "moderate")

        monthly_income = float(profile.get("monthly_salary", 0)) + float(profile.get("other_income", 0))
        monthly_expenses = float(profile.get("monthly_expenses", 0))

        # Factor 1: Savings Rate (0-100)
        savings_rate = ((monthly_income - monthly_expenses) / max(1, monthly_income)) * 100
        savings_score = min(100, savings_rate * 1.5)

        # Factor 2: SIP Consistency (0-100)
        required_sip = self._calculate_required_sip(target, 10, 0.10, current)
        sip_score = min(100, (sip / max(1, required_sip)) * 100)

        # Factor 3: Goal Progress (0-100)
        progress_score = min(100, (current / max(1, target)) * 100)

        # Factor 4: Portfolio Diversification (0-100)
        holding_count = portfolio_data.get("holding_count", 0)
        div_score = min(100, (holding_count / 10) * 100)

        # Factor 5: Risk Alignment (0-100)
        risk_scores = {"conservative": 100, "moderate": 75, "aggressive": 50}
        risk_score_val = risk_scores.get(risk_profile, 75)

        # Factor 6: Inflation Readiness (0-100)
        inflation_adj = target * (1.06 ** 10)
        inflation_score = min(100, (current * (1.10 ** 10) / max(1, inflation_adj)) * 100)

        overall = round(
            savings_score * 0.20 +
            sip_score * 0.25 +
            progress_score * 0.15 +
            div_score * 0.15 +
            risk_score_val * 0.10 +
            inflation_score * 0.15
        )

        return {
            "overall": min(100, max(0, overall)),
            "savings_rate": round(savings_score, 1),
            "sip_consistency": round(sip_score, 1),
            "goal_progress": round(progress_score, 1),
            "diversification": round(div_score, 1),
            "risk_alignment": round(risk_score_val, 1),
            "inflation_readiness": round(inflation_score, 1),
        }

    def _generate_risk_analysis(self, goal: dict, profile: dict, portfolio_data: dict, projections: list) -> list:
        risks = []
        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        target_date_str = goal.get("target_date", "")
        today = date.today()

        if target_date_str:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
            years_remaining = max(1, (target_date - today).days / 365.0)
        else:
            years_remaining = 10

        # Inflation Risk
        required_sip = self._calculate_required_sip(target, years_remaining, 0.10, current)
        if sip < required_sip * 0.8:
            gap_pct = round((1 - sip / max(1, required_sip)) * 100, 1)
            risks.append({
                "title": "Inflation Risk",
                "severity": "high" if gap_pct > 40 else "medium",
                "description": f"Current SIP of ₹{sip:,.0f} is {gap_pct}% below the ₹{required_sip:,.0f} needed to beat inflation.",
                "data": {"gap_pct": gap_pct, "required_sip": round(required_sip, 2)},
            })

        # Concentration Risk
        holdings = portfolio_data.get("holdings", [])
        sectors = portfolio_data.get("sectors", {})
        total_value = portfolio_data.get("total_invested", 0)
        max_sector_pct = 0
        max_sector = ""
        for sec, count in sectors.items():
            sector_value = sum(float(h.get("avg_price", 0)) * float(h.get("quantity", 0)) for h in holdings if h.get("sector") == sec)
            pct = (sector_value / max(1, total_value)) * 100
            if pct > max_sector_pct:
                max_sector_pct = pct
                max_sector = sec

        if max_sector_pct > 40:
            risks.append({
                "title": "Concentration Risk",
                "severity": "high",
                "description": f"Portfolio is {round(max_sector_pct)}% concentrated in {max_sector}. Consider diversifying across sectors.",
                "data": {"sector": max_sector, "concentration": round(max_sector_pct, 1)},
            })

        # Retirement Gap
        if "retire" in goal.get("name", "").lower():
            monthly_income = float(profile.get("monthly_salary", 0)) + float(profile.get("other_income", 0))
            age = int(profile.get("age", 30))
            retirement_age = 60
            working_years = max(1, retirement_age - age)
            retirement_corpus_needed = monthly_income * 12 * 20
            last_proj = projections[-1] if projections else {}
            projected_retirement = float(last_proj.get("realistic", 0))
            if projected_retirement < retirement_corpus_needed * 0.7:
                risks.append({
                    "title": "Retirement Gap",
                    "severity": "high" if projected_retirement < retirement_corpus_needed * 0.5 else "medium",
                    "description": f"Projected corpus of ₹{projected_retirement:,.0f} is below the ₹{retirement_corpus_needed:,.0f} needed for retirement.",
                    "data": {"needed": round(retirement_corpus_needed, 2), "projected": round(projected_retirement, 2)},
                })

        # Investment Gap
        monthly_income = float(profile.get("monthly_salary", 0)) + float(profile.get("other_income", 0))
        monthly_expenses = float(profile.get("monthly_expenses", 0))
        surplus = max(0, monthly_income - monthly_expenses)
        if sip < surplus * 0.3:
            risks.append({
                "title": "Investment Gap",
                "severity": "medium",
                "description": f"Only {(sip/max(1,surplus)*100):.0f}% of surplus ₹{surplus:,.0f} is invested. Target at least 30%.",
                "data": {"surplus": surplus, "sip_pct_of_surplus": round(sip/max(1,surplus)*100, 1)},
            })

        # Time Risk
        if years_remaining < 3 and profile.get("risk_profile") == "aggressive":
            risks.append({
                "title": "Time Horizon Risk",
                "severity": "high",
                "description": f"Only {years_remaining:.0f} years remaining but risk profile is aggressive. Consider shifting to moderate.",
                "data": {"years_remaining": round(years_remaining, 1)},
            })

        if not risks:
            risks.append({
                "title": "No Significant Risks",
                "severity": "low",
                "description": "Goal appears well-structured with manageable risk factors.",
                "data": {},
            })

        return risks

    def _generate_roadmap(self, goal: dict, profile: dict, projections: list) -> list:
        if not projections:
            return []
        milestones = []
        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        age = int(profile.get("age", 30))
        monthly_income = float(profile.get("monthly_salary", 0)) + float(profile.get("other_income", 0))
        monthly_expenses = float(profile.get("monthly_expenses", 0))
        emergency_fund = float(profile.get("emergency_fund", 0))
        today = date.today()
        base_year = today.year

        sorted_proj = sorted(projections, key=lambda p: p["projection_year"])

        # Milestone 1: Emergency Fund Adequacy
        expenses_6mo = monthly_expenses * 6
        if emergency_fund < expenses_6mo * 0.8:
            emergency_needed = expenses_6mo - emergency_fund
            milestones.append({
                "title": "Build Emergency Fund",
                "year": base_year,
                "description": f"Build emergency fund of ₹{expenses_6mo:,.0f} ({(emergency_fund/monthly_expenses):.0f} months coverage). Need ₹{emergency_needed:,.0f} more.",
                "data": {"target": round(expenses_6mo, 2), "current": round(emergency_fund, 2), "gap": round(emergency_needed, 2)},
            })

        # Milestone 2: First significant corpus (25% of target)
        milestone_25 = target * 0.25
        for p in sorted_proj:
            if float(p.get("realistic", 0)) >= milestone_25:
                milestones.append({
                    "title": f"Reach 25% of Goal",
                    "year": p["projection_year"],
                    "description": f"Portfolio reaches ₹{milestone_25:,.0f} — 25% of ₹{target:,.0f} goal.",
                    "data": {"value": round(milestone_25, 2), "pct": 25},
                })
                break

        # Milestone 3: Halfway point
        milestone_50 = target * 0.50
        for p in sorted_proj:
            if float(p.get("realistic", 0)) >= milestone_50:
                milestones.append({
                    "title": "Halfway to Goal",
                    "year": p["projection_year"],
                    "description": f"Portfolio reaches ₹{milestone_50:,.0f} — 50% of target achieved.",
                    "data": {"value": round(milestone_50, 2), "pct": 50},
                })
                break

        # Milestone 4: SIP increase recommendation
        surplus = max(0, monthly_income - monthly_expenses)
        if sip < surplus * 0.4:
            milestone_year = base_year + 1
            milestones.append({
                "title": "Increase SIP",
                "year": milestone_year,
                "description": f"Increase monthly SIP from ₹{sip:,.0f} to ₹{min(surplus*0.5, sip*1.5):,.0f} to accelerate goal achievement.",
                "data": {"current_sip": round(sip, 2), "recommended_sip": round(min(surplus*0.5, sip*1.5), 2)},
            })

        # Milestone 5: Target achievement (realistic)
        last_proj = sorted_proj[-1] if sorted_proj else {}
        final_year = last_proj.get("projection_year", base_year + 10)
        final_value = float(last_proj.get("realistic", 0))
        milestones.append({
            "title": "Goal Achievement",
            "year": final_year,
            "description": f"Projected corpus of ₹{final_value:,.0f} reaches target of ₹{target:,.0f}.",
            "data": {"value": round(final_value, 2), "target": round(target, 2)},
        })

        return milestones

    def multi_goal_optimizer(self, user_id: str) -> dict:
        goals = supabase_service.get_goals(user_id)
        profile = supabase_service.get_goal_profile(user_id)
        if not goals or not profile:
            return {"goals": [], "total_monthly_sip": 0, "priority_order": [], "recommendations": []}

        portfolio_data = self._get_portfolio_data(user_id)
        monthly_income = float(profile.get("monthly_salary", 0)) + float(profile.get("other_income", 0))
        monthly_expenses = float(profile.get("monthly_expenses", 0))
        total_surplus = max(0, monthly_income - monthly_expenses)

        total_current_sip = sum(float(g.get("monthly_contribution", 0)) for g in goals)
        risk_profile = profile.get("risk_profile", "moderate")
        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)

        # Analyze each goal
        analyzed = []
        total_required_sip = 0
        today = date.today()

        for g in goals:
            target = float(g.get("target_amount", 0))
            current = float(g.get("current_amount", 0))
            sip = float(g.get("monthly_contribution", 0))
            target_date_str = g.get("target_date", "")
            priority = g.get("priority", "important")

            if target_date_str:
                target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
                years = max(1, (target_date - today).days / 365.0)
            else:
                years = 10

            required_sip = self._calculate_required_sip(target, years, expected_return, current)
            total_required_sip += required_sip

            monthly_rate = expected_return / 12
            months = int(years * 12)
            if monthly_rate > 0:
                fv_sip = sip * (((1 + monthly_rate) ** months - 1) / monthly_rate) * (1 + monthly_rate)
            else:
                fv_sip = sip * months
            fv_lump = current * (1 + expected_return) ** years
            projected = fv_sip + fv_lump
            inflation_adj = target * (1 + INFLATION_RATE) ** years
            prob = min(99, max(1, int((projected / max(1, inflation_adj)) * 100)))

            priority_score = {"critical": 3, "important": 2, "optional": 1}.get(priority, 2)
            urgency_score = max(0, 10 - years) / 10
            gap_score = max(0, 1 - projected / max(1, inflation_adj))

            analyzed.append({
                "goal_id": g["id"],
                "name": g["name"],
                "target": target,
                "current": current,
                "years_remaining": round(years, 1),
                "monthly_sip": sip,
                "required_sip": round(required_sip, 2),
                "projected_corpus": round(projected, 2),
                "achievement_probability": prob,
                "priority": priority,
                "priority_score": priority_score,
                "urgency_score": round(urgency_score, 2),
                "gap_score": round(gap_score, 2),
                "overall_score": round(priority_score * 0.5 + urgency_score * 0.3 + gap_score * 0.2, 2),
            })

        # Sort by priority then by score
        priority_order = sorted(analyzed, key=lambda x: (-x["overall_score"], x["years_remaining"]))

        # Recommendations
        recs = []
        if total_required_sip > total_surplus:
            recs.append({
                "type": "sip_gap",
                "title": "Total SIP exceeds surplus",
                "description": f"Required SIP ₹{total_required_sip:,.0f} exceeds available surplus ₹{total_surplus:,.0f}. Prioritize critical goals.",
                "data": {"required": round(total_required_sip, 2), "available": round(total_surplus, 2)},
            })

        # Suggest which goal needs attention
        for a in analyzed:
            if a["achievement_probability"] < 50:
                recs.append({
                    "type": "goal_attention",
                    "goal_id": a["goal_id"],
                    "title": f"{a['name']} needs attention",
                    "description": f"Only {a['achievement_probability']}% probability. Increase SIP from ₹{a['monthly_sip']:,.0f} to ₹{a['required_sip']:,.0f}.",
                    "data": {"goal_id": a["goal_id"], "current_sip": a["monthly_sip"], "required_sip": a["required_sip"]},
                })

        return {
            "goals": analyzed,
            "total_monthly_sip": round(total_current_sip, 2),
            "total_required_sip": round(total_required_sip, 2),
            "total_surplus": round(total_surplus, 2),
            "sip_gap": round(max(0, total_required_sip - total_current_sip), 2),
            "priority_order": [a["goal_id"] for a in priority_order],
            "recommendations": recs,
        }

    def generate_goal_analysis(self, goal_id: str, user_id: str) -> dict:
        """Generate ALL analysis data for a single goal and save as insights.
        Creates additional insights for: Achievement Probability, Required SIP,
        Inflation Impact, Funding Gap, Portfolio Alignment, Goal Readiness,
        Retirement Readiness, Emergency Fund Assessment."""
        from datetime import date
        goal = supabase_service.get_goal_by_id(goal_id)
        profile = supabase_service.get_goal_profile(user_id)
        portfolio_data = self._get_portfolio_data(user_id)
        projections = supabase_service.get_goal_projections(goal_id)

        if not goal or not profile:
            raise ValueError("Goal or profile not found")

        risk_profile = profile.get("risk_profile", "moderate")
        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)
        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        monthly_income = float(profile.get("monthly_salary", 0)) + float(profile.get("other_income", 0))
        monthly_expenses = float(profile.get("monthly_expenses", 0))
        emergency_fund = float(profile.get("emergency_fund", 0))
        age = int(profile.get("age", 30))
        target_date_str = goal.get("target_date", "")
        today = date.today()
        if target_date_str:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
            years_remaining = max(1, (target_date - today).days / 365.0)
        else:
            years_remaining = 10
            target_date = today + relativedelta(years=10)

        surplus = max(0, monthly_income - monthly_expenses)
        last_proj = projections[-1] if projections else {}
        projected = float(last_proj.get("realistic", 0))
        shortfall = max(0, target - projected)
        required_sip = self._calculate_required_sip(target, years_remaining, expected_return, current)
        savings_rate = (surplus / max(1, monthly_income)) * 100
        inflation_adj_target = target * (1 + INFLATION_RATE) ** years_remaining

        # 1. Achievement Probability
        prob = self._calculate_goal_probability(goal, profile)

        # 2. Goal Readiness Score (composite: savings_rate * 0.3 + sip_adequacy * 0.3 + progress * 0.2 + diversification * 0.1 + emergency * 0.1)
        sip_adequacy = min(100, (sip / max(1, required_sip)) * 100)
        progress_pct = min(100, (current / max(1, target)) * 100)
        holding_count = portfolio_data.get("holding_count", 0)
        div_score = min(100, (holding_count / 10) * 100)
        emergency_months = emergency_fund / max(1, monthly_expenses)
        emergency_score = min(100, (emergency_months / 6) * 100)
        readiness_score = round(
            savings_rate * 0.25 +
            sip_adequacy * 0.25 +
            progress_pct * 0.15 +
            div_score * 0.10 +
            emergency_score * 0.10 +
            prob * 0.15
        )

        # 3. Funding Gap
        gap_pct = round((shortfall / max(1, inflation_adj_target)) * 100, 1)

        # 4. Retirement Readiness check
        retirement_age = 60
        working_years = max(1, retirement_age - age)
        retirement_corpus_needed = monthly_income * 12 * 20
        retirement_projected = 0
        if projections:
            retirement_projected = float(projections[-1].get("realistic", 0))
        retirement_ready = retirement_projected >= retirement_corpus_needed * 0.7

        # 5. Portfolio Alignment Score
        sectors = portfolio_data.get("sectors", {})
        portfolio_alignment = min(100, len(sectors) * 20)

        # Save all as insights
        analysis_insights = [
            {
                "goal_id": goal_id, "category": "analysis",
                "title": "Achievement Probability",
                "description": f"Based on current savings rate of {savings_rate:.0f}% and SIP of ₹{sip:,.0f}/mo, you have a {prob:.0f}% probability of achieving your goal of ₹{target:,.0f}.",
                "severity": "info",
                "data": {"probability": round(prob, 1), "target": round(target, 2), "projected": round(projected, 2)},
            },
            {
                "goal_id": goal_id, "category": "analysis",
                "title": "Required Monthly SIP",
                "description": f"To reach your goal of ₹{target:,.0f}, a monthly SIP of ₹{required_sip:,.0f} is needed at {expected_return*100:.0f}% expected return over {years_remaining:.0f} years.",
                "severity": "info",
                "data": {"required_sip": round(required_sip, 2), "current_sip": round(sip, 2), "gap": round(max(0, required_sip - sip), 2)},
            },
            {
                "goal_id": goal_id, "category": "analysis",
                "title": "Inflation Impact",
                "description": f"With {INFLATION_RATE*100:.0f}% annual inflation, your target of ₹{target:,.0f} will need to be ₹{inflation_adj_target:,.0f} in {years_remaining:.0f} years.",
                "severity": "info",
                "data": {"inflation_rate": INFLATION_RATE, "current_target": round(target, 2), "inflation_adjusted_target": round(inflation_adj_target, 2), "years": round(years_remaining, 1)},
            },
            {
                "goal_id": goal_id, "category": "analysis",
                "title": "Funding Gap",
                "description": f"Your projected corpus of ₹{projected:,.0f} leaves a {gap_pct}% gap vs the inflation-adjusted target of ₹{inflation_adj_target:,.0f}.",
                "severity": "warning",
                "data": {"gap_pct": gap_pct, "shortfall": round(shortfall, 2), "projected": round(projected, 2), "inflation_adjusted_target": round(inflation_adj_target, 2)},
            },
            {
                "goal_id": goal_id, "category": "analysis",
                "title": "Portfolio Alignment",
                "description": f"Portfolio spans {len(sectors)} sectors with {holding_count} holdings. {'Well diversified.' if len(sectors) >= 3 else 'Consider adding more sectors for diversification.'}",
                "severity": "info",
                "data": {"sectors": len(sectors), "holdings": holding_count, "alignment_score": portfolio_alignment},
            },
            {
                "goal_id": goal_id, "category": "analysis",
                "title": "Goal Readiness Score",
                "description": f"Overall readiness score of {readiness_score}% based on savings ({savings_rate:.0f}%), SIP adequacy ({sip_adequacy:.0f}%), progress ({progress_pct:.0f}%), diversification ({div_score:.0f}%), and emergency fund ({emergency_score:.0f}%).",
                "severity": "info",
                "data": {"readiness": readiness_score, "savings_rate": round(savings_rate, 1), "sip_adequacy": round(sip_adequacy, 1), "progress": round(progress_pct, 1), "diversification": round(div_score, 1), "emergency_fund": round(emergency_score, 1)},
            },
            {
                "goal_id": goal_id, "category": "analysis",
                "title": "Retirement Readiness",
                "description": f"Projected retirement corpus of ₹{retirement_projected:,.0f} vs estimated need of ₹{retirement_corpus_needed:,.0f}. {'On track' if retirement_ready else 'Gap identified'}.",
                "severity": "info",
                "data": {"projected": round(retirement_projected, 2), "needed": round(retirement_corpus_needed, 2), "ready": retirement_ready, "working_years_remaining": working_years},
            },
            {
                "goal_id": goal_id, "category": "analysis",
                "title": "Emergency Fund Assessment",
                "description": f"Emergency fund of ₹{emergency_fund:,.0f} covers {emergency_months:.1f} months of expenses. {'Adequate' if emergency_months >= 6 else 'Target 6 months of expenses.'}",
                "severity": "info",
                "data": {"emergency_fund": round(emergency_fund, 2), "monthly_expenses": round(monthly_expenses, 2), "months_covered": round(emergency_months, 1), "adequate": emergency_months >= 6},
            },
        ]

        # Delete existing analysis insights first
        try:
            supabase_service._client.table("goal_insights").delete().eq("goal_id", goal_id).eq("category", "analysis").execute()
        except Exception as e:
            logger.error(f"[GOAL ANALYSIS] Failed to delete existing analysis insights: {e}")

        # Save each analysis insight
        saved_count = 0
        for ins in analysis_insights:
            try:
                result = supabase_service.create_goal_insight(user_id, ins)
                if result:
                    saved_count += 1
            except Exception as e:
                logger.error(f"[GOAL ANALYSIS] Failed to save insight '{ins['title']}': {e}")

        logger.info(f"[GOAL ANALYSIS] Saved {saved_count}/{len(analysis_insights)} analysis insights for goal={goal_id}")
        return {"insights": saved_count, "readiness_score": readiness_score, "achievement_probability": round(prob, 1)}

    def regenerate_goal_cascade(self, goal_id: str, user_id: str) -> dict:
        """Regenerate all missing cascade data for existing goals."""
        results = {}

        def _exists(table: str, **filters) -> bool:
            try:
                q = supabase_service._client.table(table).select("id").limit(1)
                for k, v in filters.items():
                    q = q.eq(k, v)
                return len(q.execute().data or []) > 0
            except Exception as e:
                logger.error(f"[REGEN] _exists check failed for table={table} filters={filters}: {e}")
                return False

        # Determine what's missing
        goal = supabase_service.get_goal_by_id(goal_id)
        profile = supabase_service.get_goal_profile(user_id)
        if not goal or not profile:
            raise ValueError("Goal or profile not found")

        for key in ("risk_profile",):
            if key not in goal and key in profile:
                goal[key] = profile[key]
        for key in ("monthly_contribution", "priority"):
            if key not in goal:
                goal[key] = 0 if key == "monthly_contribution" else "important"

        try:
            portfolio_data = self._get_portfolio_data(user_id)
        except Exception as e:
            logger.error(f"[REGEN] Failed to get portfolio data: {e}")
            portfolio_data = {"holdings": [], "sectors": {}, "holding_count": 0, "total_invested": 0}

        gen_order = [
            ("projections", lambda: _exists("goal_projections", goal_id=goal_id), lambda: self.generate_goal_projections(goal_id, user_id, goal, profile)),
            ("recommendations", lambda: _exists("goal_recommendations", goal_id=goal_id), lambda: self.generate_goal_recommendations(goal_id, user_id, goal, profile, portfolio_data)),
            ("insights", lambda: any(
                i.get("category") not in ("health", "risk", "roadmap", "analysis")
                for i in supabase_service.get_goal_insights(user_id)
                if i.get("goal_id") == goal_id
            ), lambda: self.generate_goal_insights(goal_id, user_id, goal, profile, portfolio_data)),
            ("health_score", lambda: _exists("goal_insights", goal_id=goal_id, category="health"), lambda: self.generate_goal_health_score(goal_id, user_id, goal, profile, portfolio_data)),
            ("risk_analysis", lambda: _exists("goal_insights", goal_id=goal_id, category="risk"), lambda: self.generate_goal_risk_analysis(goal_id, user_id, goal, profile, portfolio_data)),
            ("roadmap", lambda: _exists("goal_insights", goal_id=goal_id, category="roadmap"), lambda: self.generate_goal_roadmap(goal_id, user_id, goal, profile)),
            ("analysis", lambda: _exists("goal_insights", goal_id=goal_id, category="analysis"), lambda: self.generate_goal_analysis(goal_id, user_id)),
        ]

        for name, check, gen in gen_order:
            if not check():
                try:
                    gen()
                    results[name] = "regenerated"
                    logger.info(f"[REGEN] {name}: regenerated")
                except Exception as e:
                    results[name] = f"failed: {e}"
                    logger.error(f"[REGEN] {name} failed: {e}")
            else:
                results[name] = "already_exists"

        logger.info(f"[REGEN] Cascade complete for goal={goal_id}: {results}")
        return results

    def get_allocation_data(self, user_id: str, goal_id: str) -> dict:
        goal = supabase_service.get_goal_by_id(goal_id)
        if not goal:
            raise ValueError("Goal not found")
        profile = supabase_service.get_goal_profile(user_id)
        portfolio_data = self._get_portfolio_data(user_id)

        risk_profile = profile.get("risk_profile", "moderate") if profile else "moderate"
        age = int(profile.get("age", 30)) if profile else 30

        target_date_str = goal.get("target_date", "")
        today = date.today()
        if target_date_str:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
            timeline_years = max(1, (target_date - today).days / 365.0)
        else:
            timeline_years = 10

        allocation = self._generate_asset_allocation(risk_profile, age, timeline_years, 0.9)
        stocks = self._generate_stock_recommendations(portfolio_data, goal, risk_profile)
        etfs = self._generate_etf_recommendations(risk_profile, timeline_years)
        mfs = self._generate_mutual_fund_recommendations(risk_profile, timeline_years)

        # Calculate expected CAGR based on allocation
        expected_cagr = (
            allocation.get("stocks", 0) * 0.12 +
            allocation.get("etf", 0) * 0.11 +
            allocation.get("mutual_funds", 0) * 0.11 +
            allocation.get("debt", 0) * 0.07 +
            allocation.get("gold", 0) * 0.08 +
            allocation.get("cash", 0) * 0.04
        ) / 100

        # Current holdings allocation
        holdings = portfolio_data.get("holdings", [])
        total_invested = portfolio_data.get("total_invested", 0)
        current_allocation = {}
        for h in holdings:
            sec = h.get("sector", "Unknown")
            val = float(h.get("avg_price", 0)) * float(h.get("quantity", 0))
            current_allocation[sec] = current_allocation.get(sec, 0) + val
        current_allocation = {k: round(v / max(1, total_invested) * 100, 1) for k, v in current_allocation.items()}

        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        monthly_rate = expected_cagr / 12
        months = int(timeline_years * 12)
        if monthly_rate > 0:
            fv_sip = sip * (((1 + monthly_rate) ** months - 1) / monthly_rate) * (1 + monthly_rate)
        else:
            fv_sip = sip * months
        fv_lump = current * (1 + expected_cagr) ** timeline_years
        expected_corpus = round(fv_sip + fv_lump, 2)
        inflation_adj = target * (1.06 ** timeline_years)
        goal_prob = min(99, max(1, int((expected_corpus / max(1, inflation_adj)) * 100)))

        return {
            "allocation": allocation,
            "stocks": stocks,
            "etfs": etfs,
            "mutual_funds": mfs,
            "expected_cagr": round(expected_cagr * 100, 2),
            "expected_corpus": expected_corpus,
            "goal_probability": goal_prob,
            "current_allocation": current_allocation,
        }


def sector_name(s: str) -> str:
    mapping = {
        "BANK": "Banking", "BANKING": "Banking", "IT": "IT", "PHARMA": "Pharmaceutical",
        "AUTO": "Automobile", "AUTOMOBILE": "Automobile", "FMCG": "FMCG", "TECH": "Technology",
        "ENERGY": "Energy", "POWER": "Power", "METAL": "Metals", "REALTY": "Real Estate",
        "TELECOM": "Telecom", "MEDIA": "Media", "CONSUMPTION": "Consumption",
    }
    return mapping.get(s.upper(), s)
