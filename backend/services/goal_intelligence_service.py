"""
Goal Intelligence Generation Service.

Auto-generates all AI intelligence data for goals:
- goal_health_history (score breakdown snapshots)
- ai_goal_coach (personalized coaching)
- monte_carlo_results (probability simulations)
- goal_stress_tests (scenario analysis)
- goal_simulations (what-if parameter changes)
- goal_milestones (25/50/75/100 progress)
- goal_activity_log (timeline events)
- goal_alerts (actionable notifications)
"""

import math
import random
import logging
import traceback
from datetime import datetime, date, timedelta
from typing import Optional

from backend.services.supabase_service import supabase_service
from backend.services.goal_engine_service import GoalEngineService, EXPECTED_RETURNS, INFLATION_RATE

logger = logging.getLogger("GoalIntelligenceService")

engine = GoalEngineService()


class GoalIntelligenceService:

    # =====================================================
    # GENERATE ALL (one-call entry point)
    # =====================================================

    def generate_all_intelligence(self, goal_id: str, user_id: str) -> dict:
        """
        Generate ALL intelligence data for a goal.
        Skips sections that already have data.
        Returns status report of what was generated.
        """
        logger.info(f"[INTELLIGENCE] ===== ENTERED generate_all_intelligence(goal_id={goal_id}, user_id={user_id}) =====")

        # Step 0: Fetch goal
        logger.info(f"[INTELLIGENCE] Fetching goal goal_id={goal_id}")
        goal = supabase_service.get_goal_by_id(goal_id)
        if not goal:
            err_msg = f"Goal {goal_id} not found"
            logger.error(f"[INTELLIGENCE] FATAL: {err_msg}")
            raise ValueError(err_msg)
        logger.info(f"[INTELLIGENCE] Goal found: name={goal.get('name')} target={goal.get('target_amount')}")

        # Step 0b: Fetch profile
        logger.info(f"[INTELLIGENCE] Fetching profile for user_id={user_id}")
        profile = supabase_service.get_goal_profile(user_id)
        if not profile:
            logger.warning(f"[INTELLIGENCE] No profile found for user={user_id}")
        else:
            logger.info(f"[INTELLIGENCE] Profile found: risk={profile.get('risk_profile')} salary={profile.get('monthly_salary')}")

        # Step 0c: Fetch portfolio data
        logger.info(f"[INTELLIGENCE] Fetching portfolio data for user_id={user_id}")
        try:
            portfolio_data = engine._get_portfolio_data(user_id)
            logger.info(f"[INTELLIGENCE] Portfolio data: holdings={portfolio_data.get('holding_count')} invested={portfolio_data.get('total_invested')}")
        except Exception as e:
            logger.error(f"[INTELLIGENCE] Portfolio data fetch failed: {e}\n{traceback.format_exc()}")
            portfolio_data = {"holdings": [], "total_value": 0, "total_invested": 0, "sectors": {}, "holding_count": 0}

        result = {"goal_id": goal_id, "user_id": user_id, "generated": [], "errors": []}
        logger.info(f"[INTELLIGENCE] ===== START generating all intelligence for goal={goal_id} =====")

        # Check existing data
        logger.info(f"[INTELLIGENCE] Checking existing data for goal={goal_id}")
        try:
            has_health = not self._needs_health_history(goal_id)
        except Exception as e:
            logger.error(f"[INTELLIGENCE] _needs_health_history threw: {e}\n{traceback.format_exc()}")
            has_health = False

        try:
            coach_check = supabase_service.get_ai_coach_by_goal(goal_id)
            has_coach = coach_check is not None
            logger.info(f"[INTELLIGENCE] get_ai_coach_by_goal returned: {coach_check}")
        except Exception as e:
            logger.error(f"[INTELLIGENCE] get_ai_coach_by_goal threw: {e}\n{traceback.format_exc()}")
            has_coach = False

        try:
            mc_check = supabase_service.get_monte_carlo_by_goal(goal_id)
            has_mc = mc_check is not None
            logger.info(f"[INTELLIGENCE] get_monte_carlo_by_goal returned: {mc_check}")
        except Exception as e:
            logger.error(f"[INTELLIGENCE] get_monte_carlo_by_goal threw: {e}\n{traceback.format_exc()}")
            has_mc = False

        try:
            stress_check = supabase_service.get_goal_stress_tests(goal_id)
            has_stress = len(stress_check or []) > 0
            logger.info(f"[INTELLIGENCE] get_goal_stress_tests returned: {len(stress_check)} rows")
        except Exception as e:
            logger.error(f"[INTELLIGENCE] get_goal_stress_tests threw: {e}\n{traceback.format_exc()}")
            has_stress = False

        try:
            sims_check = supabase_service.get_goal_simulations(goal_id)
            has_sims = len(sims_check or []) > 0
            logger.info(f"[INTELLIGENCE] get_goal_simulations returned: {len(sims_check)} rows")
        except Exception as e:
            logger.error(f"[INTELLIGENCE] get_goal_simulations threw: {e}\n{traceback.format_exc()}")
            has_sims = False

        try:
            milestones_check = supabase_service.get_goal_milestones(goal_id)
            has_milestones = len(milestones_check or []) > 0
            logger.info(f"[INTELLIGENCE] get_goal_milestones returned: {len(milestones_check)} rows")
        except Exception as e:
            logger.error(f"[INTELLIGENCE] get_goal_milestones threw: {e}\n{traceback.format_exc()}")
            has_milestones = False

        try:
            log_check = supabase_service.get_goal_activity_log(goal_id)
            has_log = len(log_check or []) > 0
            logger.info(f"[INTELLIGENCE] get_goal_activity_log returned: {len(log_check)} rows")
        except Exception as e:
            logger.error(f"[INTELLIGENCE] get_goal_activity_log threw: {e}\n{traceback.format_exc()}")
            has_log = False

        try:
            existing_alerts = supabase_service.get_goal_alerts(user_id) or []
            has_alerts = len([a for a in existing_alerts if a.get("goal_id") == goal_id]) > 0
            logger.info(f"[INTELLIGENCE] get_goal_alerts returned: {len(existing_alerts)} total, {len([a for a in existing_alerts if a.get('goal_id') == goal_id])} for this goal")
        except Exception as e:
            logger.error(f"[INTELLIGENCE] get_goal_alerts threw: {e}\n{traceback.format_exc()}")
            has_alerts = False

        logger.info(
            f"[INTELLIGENCE] Pre-generation check for goal={goal_id}: "
            f"health={has_health} coach={has_coach} mc={has_mc} "
            f"stress={has_stress} sims={has_sims} milestones={has_milestones} "
            f"log={has_log} alerts={has_alerts}"
        )

        # 1. Health History
        logger.info(f"[INTELLIGENCE] >>> Step 1/8: Health History (needs_generation={not has_health})")
        try:
            if not has_health:
                logger.info(f"[INTELLIGENCE] Calling generate_health_snapshot(goal_id={goal_id})")
                snapshot = self.generate_health_snapshot(goal_id, user_id, goal, profile, portfolio_data)
                logger.info(f"[INTELLIGENCE] generate_health_snapshot returned: overall={snapshot.get('overall_score') if snapshot else 'None'}")
                result["generated"].append("health_history")
                # Verify insert
                verify = supabase_service.get_goal_health_history("", goal_id=goal_id, limit=1)
                logger.info(f"[INTELLIGENCE] VERIFY health_history: count={len(verify)}")
            else:
                logger.info(f"[INTELLIGENCE] SKIP health_history: already exists")
        except Exception as e:
            err = f"health_history: {e}"
            result["errors"].append(err)
            logger.error(f"[INTELLIGENCE] FAILED health_history: {e}\n{traceback.format_exc()}")

        # 2. AI Coach
        logger.info(f"[INTELLIGENCE] >>> Step 2/8: AI Coach (needs_generation={not has_coach})")
        try:
            if not has_coach:
                logger.info(f"[INTELLIGENCE] Calling generate_ai_coach(goal_id={goal_id})")
                coach = self.generate_ai_coach(goal_id, user_id, goal, profile, portfolio_data)
                logger.info(f"[INTELLIGENCE] generate_ai_coach returned: prob={coach.get('current_probability') if coach else 'None'}")
                result["generated"].append("ai_coach")
                # Verify insert
                verify = supabase_service.get_ai_coach_by_goal(goal_id)
                logger.info(f"[INTELLIGENCE] VERIFY ai_coach: exists={verify is not None}")
            else:
                logger.info(f"[INTELLIGENCE] SKIP ai_coach: already exists")
        except Exception as e:
            err = f"ai_coach: {e}"
            result["errors"].append(err)
            logger.error(f"[INTELLIGENCE] FAILED ai_coach: {e}\n{traceback.format_exc()}")

        # 3. Monte Carlo
        logger.info(f"[INTELLIGENCE] >>> Step 3/8: Monte Carlo (needs_generation={not has_mc})")
        try:
            if not has_mc:
                logger.info(f"[INTELLIGENCE] Calling generate_monte_carlo(goal_id={goal_id})")
                mc = self.generate_monte_carlo(goal_id, user_id, goal, profile)
                logger.info(f"[INTELLIGENCE] generate_monte_carlo returned: success_prob={mc.get('success_probability') if mc else 'None'}")
                result["generated"].append("monte_carlo")
                # Verify insert
                verify = supabase_service.get_monte_carlo_by_goal(goal_id)
                logger.info(f"[INTELLIGENCE] VERIFY monte_carlo: exists={verify is not None}")
            else:
                logger.info(f"[INTELLIGENCE] SKIP monte_carlo: already exists")
        except Exception as e:
            err = f"monte_carlo: {e}"
            result["errors"].append(err)
            logger.error(f"[INTELLIGENCE] FAILED monte_carlo: {e}\n{traceback.format_exc()}")

        # 4. Stress Tests
        logger.info(f"[INTELLIGENCE] >>> Step 4/8: Stress Tests (needs_generation={not has_stress})")
        try:
            if not has_stress:
                logger.info(f"[INTELLIGENCE] Calling generate_stress_tests(goal_id={goal_id})")
                stress = self.generate_stress_tests(goal_id, user_id, goal, profile)
                logger.info(f"[INTELLIGENCE] generate_stress_tests returned: {len(stress)} scenarios")
                result["generated"].append("stress_tests")
                # Verify insert
                verify = supabase_service.get_goal_stress_tests(goal_id)
                logger.info(f"[INTELLIGENCE] VERIFY stress_tests: count={len(verify)}")
            else:
                logger.info(f"[INTELLIGENCE] SKIP stress_tests: already exists")
        except Exception as e:
            err = f"stress_tests: {e}"
            result["errors"].append(err)
            logger.error(f"[INTELLIGENCE] FAILED stress_tests: {e}\n{traceback.format_exc()}")

        # 5. Simulations (what-if)
        logger.info(f"[INTELLIGENCE] >>> Step 5/8: Simulations (needs_generation={not has_sims})")
        try:
            if not has_sims:
                logger.info(f"[INTELLIGENCE] Calling generate_simulations(goal_id={goal_id})")
                sims = self.generate_simulations(goal_id, user_id, goal, profile)
                logger.info(f"[INTELLIGENCE] generate_simulations returned: {len(sims)} simulations")
                result["generated"].append("simulations")
                # Verify insert
                verify = supabase_service.get_goal_simulations(goal_id)
                logger.info(f"[INTELLIGENCE] VERIFY simulations: count={len(verify)}")
            else:
                logger.info(f"[INTELLIGENCE] SKIP simulations: already exists")
        except Exception as e:
            err = f"simulations: {e}"
            result["errors"].append(err)
            logger.error(f"[INTELLIGENCE] FAILED simulations: {e}\n{traceback.format_exc()}")

        # 6. Milestones
        logger.info(f"[INTELLIGENCE] >>> Step 6/8: Milestones (needs_generation={not has_milestones})")
        try:
            if not has_milestones:
                logger.info(f"[INTELLIGENCE] Calling generate_milestones(goal_id={goal_id})")
                milestones = self.generate_milestones(goal_id, user_id, goal)
                logger.info(f"[INTELLIGENCE] generate_milestones returned: {len(milestones)} milestones")
                result["generated"].append("milestones")
                # Verify insert
                verify = supabase_service.get_goal_milestones(goal_id)
                logger.info(f"[INTELLIGENCE] VERIFY milestones: count={len(verify)}")
            else:
                logger.info(f"[INTELLIGENCE] SKIP milestones: already exists")
        except Exception as e:
            err = f"milestones: {e}"
            result["errors"].append(err)
            logger.error(f"[INTELLIGENCE] FAILED milestones: {e}\n{traceback.format_exc()}")

        # 7. Activity Log (initial entry)
        logger.info(f"[INTELLIGENCE] >>> Step 7/8: Activity Log (needs_generation={not has_log})")
        try:
            if not has_log:
                logger.info(f"[INTELLIGENCE] Calling generate_initial_activity(goal_id={goal_id})")
                log = self.generate_initial_activity(goal_id, user_id, goal)
                logger.info(f"[INTELLIGENCE] generate_initial_activity returned: {len(log)} entries")
                result["generated"].append("activity_log")
                # Verify insert
                verify = supabase_service.get_goal_activity_log(goal_id)
                logger.info(f"[INTELLIGENCE] VERIFY activity_log: count={len(verify)}")
            else:
                logger.info(f"[INTELLIGENCE] SKIP activity_log: already exists")
        except Exception as e:
            err = f"activity_log: {e}"
            result["errors"].append(err)
            logger.error(f"[INTELLIGENCE] FAILED activity_log: {e}\n{traceback.format_exc()}")

        # 8. Alerts
        logger.info(f"[INTELLIGENCE] >>> Step 8/8: Alerts (needs_generation={not has_alerts})")
        try:
            if not has_alerts:
                logger.info(f"[INTELLIGENCE] Calling generate_alerts(goal_id={goal_id})")
                alerts = self.generate_alerts(goal_id, user_id, goal, profile, portfolio_data)
                logger.info(f"[INTELLIGENCE] generate_alerts returned: {len(alerts)} alerts")
                result["generated"].append("alerts")
                # Verify insert
                verify = supabase_service.get_goal_alerts(user_id)
                goal_alerts = [a for a in verify if a.get("goal_id") == goal_id]
                logger.info(f"[INTELLIGENCE] VERIFY alerts: count={len(goal_alerts)}")
            else:
                logger.info(f"[INTELLIGENCE] SKIP alerts: already exists")
        except Exception as e:
            err = f"alerts: {e}"
            result["errors"].append(err)
            logger.error(f"[INTELLIGENCE] FAILED alerts: {e}\n{traceback.format_exc()}")

        logger.info(f"[INTELLIGENCE] ===== DONE generating all intelligence for goal={goal_id}: generated={result['generated']} errors={result['errors']} =====")
        return result

    def _needs_health_history(self, goal_id: str) -> bool:
        try:
            existing = supabase_service.get_goal_health_history("", goal_id=goal_id, limit=1)
            return len(existing) == 0
        except Exception:
            return True

    # =====================================================
    # 1. GOAL HEALTH HISTORY (Score Breakdown)
    # =====================================================

    def generate_health_snapshot(self, goal_id: str, user_id: str, goal: dict = None,
                                  profile: dict = None, portfolio_data: dict = None) -> dict:
        if goal is None:
            goal = supabase_service.get_goal_by_id(goal_id)
        if profile is None:
            profile = supabase_service.get_goal_profile(user_id)
        if portfolio_data is None:
            portfolio_data = engine._get_portfolio_data(user_id)

        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        risk_profile = profile.get("risk_profile", "moderate") if profile else "moderate"

        monthly_income = float(profile.get("monthly_salary", 0)) + float(profile.get("other_income", 0)) if profile else 0
        monthly_expenses = float(profile.get("monthly_expenses", 0)) if profile else 0

        # Savings Rate
        savings_rate = ((monthly_income - monthly_expenses) / max(1, monthly_income)) * 100
        savings_score = min(100, savings_rate * 1.5)

        # SIP Consistency
        required_sip = engine._calculate_required_sip(target, 10, 0.10, current)
        sip_score = min(100, (sip / max(1, required_sip)) * 100)

        # Goal Progress
        progress_score = min(100, (current / max(1, target)) * 100)

        # Diversification
        holding_count = portfolio_data.get("holding_count", 0)
        div_score = min(100, (holding_count / 10) * 100)

        # Risk Alignment
        risk_scores = {"conservative": 100, "moderate": 75, "aggressive": 50}
        risk_score_val = risk_scores.get(risk_profile, 75)

        # Inflation Readiness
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

        snapshot = {
            "user_id": user_id,
            "goal_id": goal_id,
            "overall_score": float(min(100, max(0, overall))),
            "savings_rate": float(round(savings_score, 1)),
            "sip_consistency": float(round(sip_score, 1)),
            "goal_progress": float(round(progress_score, 1)),
            "diversification": float(round(div_score, 1)),
            "risk_alignment": float(round(risk_score_val, 1)),
            "inflation_readiness": float(round(inflation_score, 1)),
            "snapshot_date": date.today().isoformat(),
            "breakdown": {
                "savings_rate_weight": 0.20,
                "sip_consistency_weight": 0.25,
                "goal_progress_weight": 0.15,
                "diversification_weight": 0.15,
                "risk_alignment_weight": 0.10,
                "inflation_readiness_weight": 0.15,
            },
        }

        logger.info(f"[INTELLIGENCE] Calling supabase.create_goal_health_snapshot with score={snapshot['overall_score']}")
        result = supabase_service.create_goal_health_snapshot(snapshot)
        logger.info(f"[INTELLIGENCE] create_goal_health_snapshot returned: {result}")
        if not result:
            # Try again if first attempt failed (might be RLS or missing columns)
            logger.warning(f"[INTELLIGENCE] First health snapshot insert returned None, retrying")
            result = supabase_service.create_goal_health_snapshot(snapshot)
            logger.info(f"[INTELLIGENCE] Retry create_goal_health_snapshot returned: {result}")

        if result:
            logger.info(f"[INTELLIGENCE] Health snapshot insert SUCCEEDED id={result.get('id')} for goal={goal_id} overall={overall}")
        else:
            logger.error(f"[INTELLIGENCE] Health snapshot insert FAILED after retry for goal={goal_id}")
        return snapshot

    # =====================================================
    # 2. AI GOAL COACH
    # =====================================================

    def generate_ai_coach(self, goal_id: str, user_id: str, goal: dict = None,
                          profile: dict = None, portfolio_data: dict = None) -> dict:
        if goal is None:
            goal = supabase_service.get_goal_by_id(goal_id)
        if profile is None:
            profile = supabase_service.get_goal_profile(user_id)
        if portfolio_data is None:
            portfolio_data = engine._get_portfolio_data(user_id)

        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        target_date_str = goal.get("target_date", "")
        risk_profile = profile.get("risk_profile", "moderate") if profile else "moderate"

        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)
        today = date.today()
        if target_date_str:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
            years_remaining = max(1, (target_date - today).days / 365.0)
        else:
            years_remaining = 10

        required_sip = engine._calculate_required_sip(target, years_remaining, expected_return, current)
        current_probability = min(95, (sip / max(1, required_sip)) * 100) if required_sip > 0 else 50
        current_probability = max(5, current_probability)

        target_probability = 80.0
        sip_gap = max(0, required_sip - sip)
        sip_increase = round(sip_gap, 0)

        delay_years = 0
        if sip_gap > 0:
            delay_years = int(math.ceil(sip_gap / max(1, sip) / 12))

        impact_score = round((target_probability - current_probability) / 2, 1)
        impact_score = max(0, min(100, impact_score))

        confidence_score = round(65 + (holding_count := portfolio_data.get("holding_count", 0)) * 2, 1)
        confidence_score = min(95, confidence_score)

        # Generate coach message
        if current_probability >= 80:
            coach_message = (
                f"Your goal '{goal.get('name', '')}' is on track with a {current_probability:.0f}% "
                f"success probability. Maintain your current SIP of ₹{sip:,.0f} to reach your "
                f"target of ₹{target:,.0f}. Consider increasing contributions to build a safety buffer."
            )
        elif current_probability >= 50:
            coach_message = (
                f"Your goal '{goal.get('name', '')}' has a {current_probability:.0f}% success probability. "
                f"Increasing your monthly SIP by ₹{sip_increase:,.0f} "
                f"would boost your probability to {target_probability:.0f}%. "
                f"Review your portfolio allocation to optimize returns."
            )
        else:
            coach_message = (
                f"Your goal '{goal.get('name', '')}' needs attention with a {current_probability:.0f}% "
                f"success probability. Consider increasing your monthly SIP by ₹{sip_increase:,.0f} "
                f"or extending your timeline by {delay_years} year(s). "
                f"A more aggressive investment strategy may help close the gap."
            )

        allocation_changes = {}
        holding_count = portfolio_data.get("holding_count", 0)
        if holding_count < 5:
            allocation_changes = {
                "recommendation": "Increase diversification",
                "detail": f"Current holdings: {holding_count}. Target: 8-12 for optimal diversification."
            }
        else:
            allocation_changes = {
                "recommendation": "Maintain current allocation",
                "detail": "Your portfolio has adequate diversification."
            }

        coach_data = {
            "user_id": user_id,
            "goal_id": goal_id,
            "current_probability": float(round(current_probability, 1)),
            "target_probability": target_probability,
            "recommended_sip_increase": float(sip_increase),
            "recommended_goal_delay": delay_years,
            "recommended_allocation_changes": allocation_changes,
            "coach_message": coach_message,
            "action_priority": 1 if current_probability < 50 else (2 if current_probability < 80 else 3),
            "impact_score": impact_score,
            "confidence_score": confidence_score,
            "is_active": True,
        }

        logger.info(f"[INTELLIGENCE] Calling create_or_update_ai_coach for goal={goal_id}")
        result = supabase_service.create_or_update_ai_coach(coach_data)
        logger.info(f"[INTELLIGENCE] create_or_update_ai_coach returned: {result}")
        if result:
            logger.info(f"[INTELLIGENCE] AI Coach insert SUCCEEDED id={result.get('id')} for goal={goal_id}")
        else:
            logger.error(f"[INTELLIGENCE] AI Coach insert FAILED for goal={goal_id}")
        return coach_data

    # =====================================================
    # 3. MONTE CARLO RESULTS
    # =====================================================

    def generate_monte_carlo(self, goal_id: str, user_id: str, goal: dict = None,
                             profile: dict = None) -> dict:
        if goal is None:
            goal = supabase_service.get_goal_by_id(goal_id)
        if profile is None:
            profile = supabase_service.get_goal_profile(user_id)

        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        target_date_str = goal.get("target_date", "")
        risk_profile = profile.get("risk_profile", "moderate") if profile else "moderate"

        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)
        volatility = {"conservative": 0.08, "moderate": 0.15, "aggressive": 0.22}
        vol = volatility.get(risk_profile, 0.15)

        today = date.today()
        if target_date_str:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
            years_remaining = max(1, (target_date - today).days / 365.0)
        else:
            years_remaining = 10

        # Run 10,000 Monte Carlo simulations
        simulations_run = 10000
        outcomes = []
        monthly_rate = expected_return / 12
        monthly_vol = vol / math.sqrt(12)
        months = int(years_remaining * 12)

        for _ in range(simulations_run):
            corpus = current
            for _ in range(months):
                ret = random.gauss(monthly_rate, monthly_vol)
                corpus = corpus * (1 + ret) + sip
            outcomes.append(corpus)

        outcomes.sort()
        success_count = sum(1 for o in outcomes if o >= target)
        partial_count = sum(1 for o in outcomes if o >= target * 0.7 and o < target)
        failure_count = simulations_run - success_count - partial_count

        success_prob = round((success_count / simulations_run) * 100, 2)
        partial_prob = round((partial_count / simulations_run) * 100, 2)
        failure_prob = round((failure_count / simulations_run) * 100, 2)

        p10 = outcomes[int(simulations_run * 0.10)]
        p50 = outcomes[int(simulations_run * 0.50)]
        p90 = outcomes[int(simulations_run * 0.90)]

        mean_outcome = sum(outcomes) / simulations_run
        variance = sum((o - mean_outcome) ** 2 for o in outcomes) / simulations_run
        std_dev = math.sqrt(variance)

        # Confidence level based on how many simulations hit the target
        confidence = round(success_prob * (1 - vol), 2)

        mc_data = {
            "user_id": user_id,
            "goal_id": goal_id,
            "simulations_run": simulations_run,
            "success_probability": float(success_prob),
            "partial_success_probability": float(partial_prob),
            "failure_probability": float(failure_prob),
            "median_outcome": float(round(p50, 2)),
            "best_case_outcome": float(round(outcomes[-1], 2)),
            "worst_case_outcome": float(round(outcomes[0], 2)),
            "percentile_10": float(round(p10, 2)),
            "percentile_50": float(round(p50, 2)),
            "percentile_90": float(round(p90, 2)),
            "confidence_level": float(confidence),
            "std_deviation": float(round(std_dev, 2)),
            "expected_return": float(round(expected_return * 100, 2)),
            "volatility": float(round(vol * 100, 2)),
        }

        logger.info(f"[INTELLIGENCE] Calling create_monte_carlo_result for goal={goal_id}")
        result = supabase_service.create_monte_carlo_result(mc_data)
        logger.info(f"[INTELLIGENCE] create_monte_carlo_result returned: {result}")
        if result:
            logger.info(f"[INTELLIGENCE] Monte Carlo insert SUCCEEDED id={result.get('id')} for goal={goal_id}")
        else:
            logger.error(f"[INTELLIGENCE] Monte Carlo insert FAILED for goal={goal_id}")
        return mc_data

    # =====================================================
    # 4. GOAL STRESS TESTS
    # =====================================================

    def generate_stress_tests(self, goal_id: str, user_id: str, goal: dict = None,
                              profile: dict = None) -> list:
        if goal is None:
            goal = supabase_service.get_goal_by_id(goal_id)
        if profile is None:
            profile = supabase_service.get_goal_profile(user_id)

        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        risk_profile = profile.get("risk_profile", "moderate") if profile else "moderate"
        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)

        today = date.today()
        target_date_str = goal.get("target_date", "")
        if target_date_str:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
            years = max(1, (target_date - today).days / 365.0)
        else:
            years = 10

        def project_corpus(ret: float, years: float) -> float:
            monthly_rate = ret / 12
            months = int(years * 12)
            if monthly_rate > 0:
                fv_sip = sip * (((1 + monthly_rate) ** months - 1) / monthly_rate) * (1 + monthly_rate)
            else:
                fv_sip = sip * months
            fv_current = current * (1 + ret) ** years
            return fv_current + fv_sip

        def probability(ret: float, target: float, current: float, sip: float, years: float) -> float:
            corpus = project_corpus(ret, years)
            if corpus >= target:
                return min(99, round((corpus / target) * 50, 1))
            return round((corpus / target) * 100, 1)

        base_corpus = project_corpus(expected_return, years)
        base_prob = probability(expected_return, target, current, sip, years)

        scenarios = [
            {
                "scenario_name": "Market Crash -30%",
                "scenario_description": "Severe market downturn reducing portfolio value by 30%, typical of major corrections",
                "market_decline_pct": -30.0,
                "inflation_shock_pct": 0,
                "return_reduction_pct": 5.0,
                "severity": "high",
            },
            {
                "scenario_name": "Inflation Shock +3%",
                "scenario_description": "Inflation spikes 3% above baseline, eroding real returns significantly",
                "market_decline_pct": 0,
                "inflation_shock_pct": 3.0,
                "return_reduction_pct": 3.0,
                "severity": "medium",
            },
            {
                "scenario_name": "Low Return Environment",
                "scenario_description": "Sustained period of below-average returns across all asset classes",
                "market_decline_pct": -10.0,
                "inflation_shock_pct": 1.0,
                "return_reduction_pct": 4.0,
                "severity": "medium",
            },
            {
                "scenario_name": "High Growth Scenario",
                "scenario_description": "Favorable market conditions with above-average returns",
                "market_decline_pct": 10.0,
                "inflation_shock_pct": -1.0,
                "return_reduction_pct": -3.0,
                "severity": "low",
            },
        ]

        saved = []
        for scenario in scenarios:
            stressed_ret = expected_return - (scenario["return_reduction_pct"] / 100)
            stressed_ret = max(0.01, stressed_ret)

            stressed_corpus = project_corpus(stressed_ret, years)
            stressed_prob = probability(stressed_ret, target, current, sip, years)
            impact_diff = round(stressed_prob - base_prob, 1)
            recovery_sip = 0
            if stressed_prob < base_prob * 0.7:
                recovery_sip = round(sip * 0.3, 0)

            stress_data = {
                "user_id": user_id,
                "goal_id": goal_id,
                "scenario_name": scenario["scenario_name"],
                "scenario_description": scenario["scenario_description"],
                "market_decline_pct": scenario["market_decline_pct"],
                "inflation_shock_pct": scenario["inflation_shock_pct"],
                "return_reduction_pct": scenario["return_reduction_pct"],
                "original_probability": float(round(base_prob, 1)),
                "stressed_probability": float(stressed_prob),
                "impact_difference": float(impact_diff),
                "projected_corpus": float(round(base_corpus, 2)),
                "stressed_corpus": float(round(stressed_corpus, 2)),
                "recovery_sip_required": float(recovery_sip),
                "severity": scenario["severity"],
            }

            result = supabase_service.create_goal_stress_test(stress_data)
            if result:
                saved.append(result)

        logger.info(f"[INTELLIGENCE] Stress tests saved for goal={goal_id} count={len(saved)}")
        return saved

    # =====================================================
    # 5. GOAL SIMULATIONS (What-If)
    # =====================================================

    def generate_simulations(self, goal_id: str, user_id: str, goal: dict = None,
                             profile: dict = None) -> list:
        if goal is None:
            goal = supabase_service.get_goal_by_id(goal_id)
        if profile is None:
            profile = supabase_service.get_goal_profile(user_id)

        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        risk_profile = profile.get("risk_profile", "moderate") if profile else "moderate"

        today = date.today()
        target_date_str = goal.get("target_date", "")
        if target_date_str:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
            years = max(1, (target_date - today).days / 365.0)
        else:
            years = 10

        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)

        def project(ret: float, sip_amt: float, years: float) -> float:
            monthly_rate = ret / 12
            months = int(years * 12)
            if monthly_rate > 0:
                fv_sip = sip_amt * (((1 + monthly_rate) ** months - 1) / monthly_rate) * (1 + monthly_rate)
            else:
                fv_sip = sip_amt * months
            fv_current = current * (1 + ret) ** years
            return fv_current + fv_sip

        def prob(corpus: float, target: float) -> float:
            if corpus >= target:
                return min(99, round((corpus / target) * 50, 1))
            return round((corpus / target) * 100, 1)

        base_corpus = project(expected_return, sip, years)
        base_prob = prob(base_corpus, target)

        params = [
            ("monthly_contribution", "Increase SIP by 25%", sip * 1.25, f"Increase monthly SIP from ₹{sip:,.0f} to ₹{sip*1.25:,.0f}"),
            ("monthly_contribution", "Increase SIP by 50%", sip * 1.50, f"Increase monthly SIP from ₹{sip:,.0f} to ₹{sip*1.50:,.0f}"),
            ("monthly_contribution", "Decrease SIP by 20%", sip * 0.80, f"Reduce monthly SIP from ₹{sip:,.0f} to ₹{sip*0.80:,.0f}"),
            ("risk_profile", "Switch to Aggressive", 0, "Moving to aggressive allocation for higher potential returns"),
            ("target_date", "Extend by 3 Years", 0, f"Extending goal timeline from {int(years)} to {int(years+3)} years"),
        ]

        saved = []
        for param_name, label, param_value, desc in params:
            if param_name == "monthly_contribution":
                sim_corpus = project(expected_return, param_value, years)
                sim_prob = prob(sim_corpus, target)
            elif param_name == "risk_profile":
                aggressive_ret = EXPECTED_RETURNS.get("aggressive", 0.12)
                sim_corpus = project(aggressive_ret, sip, years)
                sim_prob = prob(sim_corpus, target)
            elif param_name == "target_date":
                extended_years = years + 3
                sim_corpus = project(expected_return, sip, extended_years)
                sim_prob = prob(sim_corpus, target)
            else:
                continue

            sim_data = {
                "user_id": user_id,
                "goal_id": goal_id,
                "simulation_type": param_name,
                "parameter_name": label,
                "parameter_value": float(param_value) if isinstance(param_value, (int, float)) else 0,
                "original_probability": float(round(base_prob, 2)),
                "simulated_probability": float(round(sim_prob, 2)),
                "probability_delta": float(round(sim_prob - base_prob, 2)),
                "projected_corpus": float(round(sim_corpus, 2)),
                "description": desc,
            }

            result = supabase_service.create_goal_simulation(sim_data)
            if result:
                saved.append(result)

        logger.info(f"[INTELLIGENCE] Simulations saved for goal={goal_id} count={len(saved)}")
        return saved

    # =====================================================
    # 6. GOAL MILESTONES
    # =====================================================

    def generate_milestones(self, goal_id: str, user_id: str, goal: dict = None) -> list:
        if goal is None:
            goal = supabase_service.get_goal_by_id(goal_id)

        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        target_date_str = goal.get("target_date", "")

        today = date.today()
        if target_date_str:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
            total_days = (target_date - today).days
        else:
            total_days = 365 * 10

        milestones_config = [
            (25.0, "25% Funded", "Quarter way to your goal. Keep consistent."),
            (50.0, "50% Funded", "Halfway there! Stay disciplined."),
            (75.0, "75% Funded", "Almost there. Increase momentum."),
            (100.0, "100% Funded — Goal Complete!", "Congratulations! You've reached your target."),
        ]

        is_achieved = current >= target
        milestone_percentages = [m[0] for m in milestones_config]
        achieved_percentages = [p for p in milestone_percentages if p <= (current / max(1, target)) * 100] if target > 0 else []

        saved = []
        for pct, label, desc in milestones_config:
            milestone_date = None
            achieved = pct in [25.0] and current >= target * 0.25
            achieved = achieved or (pct in [50.0] and current >= target * 0.50)
            achieved = achieved or (pct in [75.0] and current >= target * 0.75)
            achieved = achieved or (pct == 100.0 and is_achieved)

            if achieved:
                milestone_date = today.isoformat()

            milestone_data = {
                "user_id": user_id,
                "goal_id": goal_id,
                "milestone_type": "progress",
                "milestone_percentage": pct,
                "milestone_label": label,
                "is_achieved": achieved,
                "achieved_date": milestone_date,
                "description": desc,
            }

            result = supabase_service.create_goal_milestone(milestone_data)
            if result:
                saved.append(result)

        logger.info(f"[INTELLIGENCE] Milestones saved for goal={goal_id} count={len(saved)}")
        return saved

    # =====================================================
    # 7. GOAL ACTIVITY LOG (Initial Entry)
    # =====================================================

    def generate_initial_activity(self, goal_id: str, user_id: str, goal: dict = None) -> list:
        if goal is None:
            goal = supabase_service.get_goal_by_id(goal_id)

        activities = [
            {
                "activity_type": "goal_created",
                "activity_label": "Goal Created",
                "description": f"Goal '{goal.get('name', '')}' was created with target of ₹{float(goal.get('target_amount', 0)):,.0f}",
                "metadata": {"target_amount": float(goal.get("target_amount", 0)), "name": goal.get("name", "")},
            },
            {
                "activity_type": "analysis_generated",
                "activity_label": "AI Analysis Generated",
                "description": "AI Wealth Engine completed initial goal analysis and projections",
                "metadata": {},
            },
        ]

        saved = []
        for i, activity in enumerate(activities):
            activity_data = {
                "user_id": user_id,
                "goal_id": goal_id,
                "activity_type": activity["activity_type"],
                "activity_label": activity["activity_label"],
                "description": activity["description"],
                "metadata": activity["metadata"],
            }
            logger.info(f"[INTELLIGENCE] ABOUT TO INSERT goal_activity_log entry {i+1}/{len(activities)}: type={activity['activity_type']} goal_id={goal_id}")
            result = supabase_service.create_goal_activity(activity_data)
            logger.info(f"[INTELLIGENCE] create_goal_activity returned: {result}")
            if result:
                saved.append(result)
                logger.info(f"[INTELLIGENCE] Activity log entry {i+1} INSERTED id={result.get('id')}")
            else:
                logger.error(f"[INTELLIGENCE] Activity log entry {i+1} FAILED to insert")

        logger.info(f"[INTELLIGENCE] Activity log saved for goal={goal_id} count={len(saved)} out of {len(activities)}")
        return saved

    # =====================================================
    # 8. GOAL ALERTS
    # =====================================================

    def generate_alerts(self, goal_id: str, user_id: str, goal: dict = None,
                        profile: dict = None, portfolio_data: dict = None) -> list:
        if goal is None:
            goal = supabase_service.get_goal_by_id(goal_id)
        if profile is None:
            profile = supabase_service.get_goal_profile(user_id)
        if portfolio_data is None:
            portfolio_data = engine._get_portfolio_data(user_id)

        target = float(goal.get("target_amount", 0))
        current = float(goal.get("current_amount", 0))
        sip = float(goal.get("monthly_contribution", 0))
        target_date_str = goal.get("target_date", "")
        risk_profile = profile.get("risk_profile", "moderate") if profile else "moderate"

        today = date.today()
        if target_date_str:
            target_date = datetime.strptime(target_date_str, "%Y-%m-%d").date()
            years_remaining = max(1, (target_date - today).days / 365.0)
        else:
            years_remaining = 10

        expected_return = EXPECTED_RETURNS.get(risk_profile, 0.10)
        required_sip = engine._calculate_required_sip(target, years_remaining, expected_return, current)
        progress_pct = (current / max(1, target)) * 100
        holding_count = portfolio_data.get("holding_count", 0)

        alerts = []

        # SIP gap alert
        if required_sip > sip and required_sip > 0:
            gap_pct = round((1 - sip / required_sip) * 100, 1)
            alerts.append({
                "alert_type": "sip_gap",
                "severity": "high" if gap_pct > 40 else "medium",
                "title": "SIP Funding Gap Detected",
                "description": f"Current SIP of ₹{sip:,.0f} is {gap_pct}% below the recommended ₹{required_sip:,.0f}",
                "metric_name": "monthly_contribution",
                "metric_value": float(sip),
                "threshold_value": float(required_sip),
                "impact_description": f"May reduce goal success probability by {gap_pct * 0.5:.0f}%",
                "suggested_action": f"Increase monthly SIP to at least ₹{required_sip:,.0f}",
            })

        # Low diversification alert
        if holding_count < 5:
            alerts.append({
                "alert_type": "low_diversification",
                "severity": "medium",
                "title": "Portfolio Concentration Risk",
                "description": f"Only {holding_count} holdings — below the recommended 8-12 for proper diversification",
                "metric_name": "holding_count",
                "metric_value": float(holding_count),
                "threshold_value": 8.0,
                "impact_description": "Concentrated portfolios have higher volatility and downside risk",
                "suggested_action": "Add 3-7 more positions across different sectors",
            })

        # Low progress alert  
        if progress_pct < 25 and years_remaining < 5:
            alerts.append({
                "alert_type": "progress_shortfall",
                "severity": "high",
                "title": "Goal Progress Behind Schedule",
                "description": f"Only {progress_pct:.0f}% funded with {years_remaining:.0f} years remaining",
                "metric_name": "goal_progress",
                "metric_value": float(progress_pct),
                "threshold_value": 25.0,
                "impact_description": "May require significant course correction to meet target",
                "suggested_action": "Increase SIP or extend target date",
            })

        # No portfolio alert
        if holding_count == 0:
            alerts.append({
                "alert_type": "no_portfolio",
                "severity": "high",
                "title": "No Portfolio Linked",
                "description": "This goal has no investment portfolio. Add holdings to track progress.",
                "metric_name": "holding_count",
                "metric_value": 0.0,
                "threshold_value": 1.0,
                "impact_description": "Cannot track investment performance toward this goal",
                "suggested_action": "Upload or add portfolio holdings in the Portfolio section",
            })

        if not alerts:
            alerts.append({
                "alert_type": "on_track",
                "severity": "low",
                "title": "Goal On Track",
                "description": f"Goal is {progress_pct:.0f}% funded with {years_remaining:.0f} years remaining",
                "metric_name": "goal_progress",
                "metric_value": float(progress_pct),
                "threshold_value": 100.0,
                "impact_description": "Continue current strategy",
                "suggested_action": "Review quarterly and adjust for inflation",
            })

        saved = []
        for alert in alerts:
            alert_data = {
                "user_id": user_id,
                "goal_id": goal_id,
                **alert,
            }
            result = supabase_service.create_goal_alert(alert_data)
            if result:
                saved.append(result)

        logger.info(f"[INTELLIGENCE] Alerts saved for goal={goal_id} count={len(saved)}")
        return saved


# Singleton instance
goal_intelligence_service = GoalIntelligenceService()
