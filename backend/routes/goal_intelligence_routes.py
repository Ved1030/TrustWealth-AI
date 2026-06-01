from fastapi import APIRouter, HTTPException, Body
from typing import Optional
from backend.services.supabase_service import supabase_service
from backend.services.goal_intelligence_service import goal_intelligence_service

router = APIRouter(
    prefix="/goal-intelligence",
    tags=["Goal Intelligence"]
)


# =====================================================
# GENERATE ALL INTELLIGENCE DATA (auto-generation)
# =====================================================

@router.post("/generate/{goal_id}")
def generate_goal_intelligence(goal_id: str, data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id:
            raise HTTPException(status_code=400, detail="user_id required")

        result = goal_intelligence_service.generate_all_intelligence(goal_id, user_id)
        return {
            "success": True,
            "data": {
                "goal_id": goal_id,
                "generated": result["generated"],
                "errors": result["errors"],
                "has_errors": len(result["errors"]) > 0,
            },
        }
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# FINANCIAL FREEDOM SCORE (aggregate health history)
# =====================================================

@router.get("/financial-freedom/{user_id}")
def get_financial_freedom_score(user_id: str):
    try:
        history = supabase_service.get_goal_health_history(user_id, goal_id=None, limit=2)
        if not history:
            return {"success": True, "data": None}

        current = history[0]
        previous = history[1] if len(history) > 1 else None
        change = 0
        if previous and previous.get("overall_score", 0) > 0:
            change = ((current.get("overall_score", 0) - previous.get("overall_score", 0)) / previous.get("overall_score", 0)) * 100

        trend = "up" if change > 1 else ("down" if change < -1 else "stable")

        return {"success": True, "data": {
            "current_score": current.get("overall_score", 0),
            "previous_score": previous.get("overall_score", 0) if previous else current.get("overall_score", 0),
            "change_percentage": round(change, 2),
            "trend": trend,
            "history": history,
        }}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# GOAL SUCCESS SCORE (from Monte Carlo)
# =====================================================

@router.get("/success-score/{user_id}")
def get_goal_success_score(user_id: str):
    try:
        results = supabase_service.get_monte_carlo_results(user_id)
        if not results:
            return {"success": True, "data": None}

        latest_per_goal = {}
        for r in results:
            gid = r.get("goal_id")
            if gid and gid not in latest_per_goal:
                latest_per_goal[gid] = r

        vals = list(latest_per_goal.values())
        total_sims = sum(r.get("simulations_run", 0) for r in vals)
        weighted_prob = 0
        if total_sims > 0:
            weighted_prob = sum(r.get("success_probability", 0) * r.get("simulations_run", 0) for r in vals) / total_sims
        elif vals:
            weighted_prob = sum(r.get("success_probability", 0) for r in vals) / len(vals)

        avg_confidence = sum(r.get("confidence_level", 0) for r in vals) / len(vals) if vals else 0

        return {"success": True, "data": {
            "overall_percentage": round(weighted_prob, 2),
            "trend": 0,
            "confidence": round(avg_confidence, 2),
            "total_goals": len(vals),
            "results": vals,
        }}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# MONTHLY GAP ANALYSIS
# =====================================================

@router.get("/monthly-gap/{user_id}")
def get_monthly_gap_analysis(user_id: str):
    try:
        data = supabase_service.get_optimizer_with_allocations(user_id)
        if not data:
            return {"success": True, "data": None}

        return {"success": True, "data": {
            "available_sip": data.get("total_available_sip", 0),
            "required_sip": data.get("total_required_sip", 0),
            "monthly_gap": data.get("monthly_gap", 0),
            "funding_status": data.get("funding_status", "underfunded"),
            "optimizer": data,
        }}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# AI COACH SUMMARY
# =====================================================

@router.get("/coach-summary/{user_id}")
def get_ai_coach_summary(user_id: str):
    try:
        actions = supabase_service.get_ai_coach_summary(user_id, limit=3)
        if not actions:
            return {"success": True, "data": None}

        return {"success": True, "data": {
            "actions": actions,
            "total_actions": len(actions),
        }}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# MONTE CARLO PROBABILITY BREAKDOWN (per goal)
# =====================================================

@router.get("/monte-carlo/{goal_id}")
def get_monte_carlo_probability(goal_id: str):
    try:
        data = supabase_service.get_monte_carlo_by_goal(goal_id)
        if not data:
            return {"success": True, "data": None}

        return {"success": True, "data": {
            "success": data.get("success_probability", 0),
            "partial": data.get("partial_success_probability", 0),
            "failure": data.get("failure_probability", 0),
            "confidence": data.get("confidence_level", 0),
            "simulations_run": data.get("simulations_run", 0),
        }}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# SCORE BREAKDOWN (Explainability)
# =====================================================

@router.get("/score-breakdown/{goal_id}")
def get_score_breakdown(goal_id: str):
    try:
        history = supabase_service.get_goal_health_history("", goal_id=goal_id, limit=1)
        data = history[0] if history else None
        if not data:
            return {"success": True, "data": None}

        def contribute(score: float) -> str:
            return "positive" if score >= 70 else ("negative" if score < 40 else "neutral")

        return {"success": True, "data": {
            "savings_rate": {"score": data.get("savings_rate", 0), "label": "Savings Rate", "contribution": contribute(data.get("savings_rate", 0))},
            "time_horizon": {"score": data.get("goal_progress", 0), "label": "Time Horizon", "contribution": contribute(data.get("goal_progress", 0))},
            "inflation_impact": {"score": data.get("inflation_readiness", 0), "label": "Inflation Impact", "contribution": contribute(data.get("inflation_readiness", 0))},
            "diversification": {"score": data.get("diversification", 0), "label": "Diversification", "contribution": contribute(data.get("diversification", 0))},
            "risk_alignment": {"score": data.get("risk_alignment", 0), "label": "Risk Alignment", "contribution": contribute(data.get("risk_alignment", 0))},
            "investment_gap": {"score": data.get("sip_consistency", 0), "label": "Investment Gap", "contribution": contribute(data.get("sip_consistency", 0))},
        }}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# AI COACH (per goal)
# =====================================================

@router.get("/coach/{goal_id}")
def get_ai_coach_by_goal(goal_id: str):
    try:
        data = supabase_service.get_ai_coach_by_goal(goal_id)
        return {"success": True, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# GOAL SIMULATIONS
# =====================================================

@router.get("/simulations/{goal_id}")
def get_goal_simulations(goal_id: str):
    try:
        data = supabase_service.get_goal_simulations(goal_id)
        return {"success": True, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# STRESS TESTS
# =====================================================

@router.get("/stress-tests/{goal_id}")
def get_goal_stress_tests(goal_id: str):
    try:
        data = supabase_service.get_goal_stress_tests(goal_id)
        return {"success": True, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# LIFE EVENTS
# =====================================================

@router.get("/life-events/{user_id}")
def get_life_events(user_id: str):
    try:
        data = supabase_service.get_life_events(user_id)
        return {"success": True, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/life-events")
def create_life_event(data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id:
            raise HTTPException(status_code=400, detail="user_id required")
        result = supabase_service.create_life_event(data)
        if not result:
            raise HTTPException(status_code=500, detail="Failed to create life event")
        return {"success": True, "data": result}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# GOAL DEPENDENCIES
# =====================================================

@router.get("/dependencies/{user_id}")
def get_goal_dependencies(user_id: str):
    try:
        data = supabase_service.get_goal_dependencies(user_id)
        return {"success": True, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# GOAL MILESTONES
# =====================================================

@router.get("/milestones/{goal_id}")
def get_goal_milestones(goal_id: str):
    try:
        data = supabase_service.get_goal_milestones(goal_id)
        return {"success": True, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# GOAL ACTIVITY LOG
# =====================================================

@router.get("/activity-log/{goal_id}")
def get_goal_activity_log(goal_id: str, limit: int = 50):
    try:
        data = supabase_service.get_goal_activity_log(goal_id, limit=limit)
        return {"success": True, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# GOAL ALERTS
# =====================================================

@router.get("/alerts/{user_id}")
def get_goal_alerts(user_id: str):
    try:
        data = supabase_service.get_goal_alerts(user_id)
        return {"success": True, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.patch("/alerts/{alert_id}/dismiss")
def dismiss_goal_alert(alert_id: str):
    try:
        success = supabase_service.dismiss_goal_alert(alert_id)
        return {"success": success, "data": None}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.patch("/alerts/{alert_id}/read")
def mark_goal_alert_read(alert_id: str):
    try:
        success = supabase_service.mark_goal_alert_read(alert_id)
        return {"success": success, "data": None}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# OPTIMIZER DATA (latest)
# =====================================================

@router.get("/optimizer/{user_id}")
def get_optimizer_data(user_id: str):
    try:
        data = supabase_service.get_optimizer_with_allocations(user_id)
        return {"success": True, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# GOAL HEALTH HISTORY (aggregate for dashboard)
# =====================================================

@router.get("/health-history/{user_id}")
def get_goal_health_history(user_id: str, limit: int = 12):
    try:
        data = supabase_service.get_goal_health_history(user_id, goal_id=None, limit=limit)
        return {"success": True, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# ALL MONTE CARLO RESULTS (for trending)
# =====================================================

@router.get("/all-monte-carlo/{user_id}")
def get_all_monte_carlo_results(user_id: str):
    try:
        data = supabase_service.get_monte_carlo_results(user_id)
        return {"success": True, "data": data}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
