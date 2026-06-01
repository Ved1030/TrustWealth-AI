import logging
from fastapi import APIRouter, HTTPException, Body
from typing import Optional
from backend.services.goal_engine_service import GoalEngineService
from backend.services.supabase_service import supabase_service

logger = logging.getLogger("GoalEngineRoutes")

router = APIRouter(
    prefix="/goals",
    tags=["Goal Engine"]
)

service = GoalEngineService()


@router.get("/overview/{user_id}")
def get_goal_overview(user_id: str):
    try:
        result = service.get_goal_overview(user_id)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/user/{user_id}")
def list_user_goals(user_id: str):
    try:
        goals = supabase_service.get_goals(user_id)
        profile = supabase_service.get_goal_profile(user_id)
        return {"success": True, "data": {"goals": goals, "profile": profile}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/profile")
def save_profile(data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id:
            raise HTTPException(status_code=400, detail="user_id required")
        result = service.create_or_update_profile(user_id, data)
        return {"success": True, "data": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/profile/{user_id}")
def get_profile(user_id: str):
    try:
        result = service.get_profile(user_id)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/create")
def create_goal(data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id:
            raise HTTPException(status_code=400, detail="user_id required")
        goal_data = {
            "name": data.get("name", ""),
            "goal_type": data.get("goal_type", "custom"),
            "target_amount": float(data.get("target_amount", 0)),
            "current_amount": float(data.get("current_amount", 0)),
            "current_savings": float(data.get("current_savings", 0)),
            "monthly_contribution": float(data.get("monthly_contribution", 0)),
            "category": data.get("category", "Other"),
            "priority": data.get("priority", "important"),
            "risk_profile": data.get("risk_profile", "moderate"),
            "target_date": data.get("target_date", ""),
            "notes": data.get("notes", ""),
        }
        result = service.create_goal_with_projections(user_id, goal_data)
        return {"success": True, "data": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{goal_id}/dashboard")
def get_goal_dashboard(goal_id: str, user_id: str):
    try:
        result = service.get_goal_dashboard(goal_id, user_id)
        return {"success": True, "data": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{goal_id}/projections")
def get_goal_projections(goal_id: str):
    try:
        projections = supabase_service.get_goal_projections(goal_id)
        return {"success": True, "data": projections}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{goal_id}/recommendations")
def get_goal_recommendations(goal_id: str):
    try:
        recs = supabase_service.get_goal_recommendations(goal_id)
        return {"success": True, "data": recs}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/insights/{user_id}")
def get_goal_insights(user_id: str, goal_id: Optional[str] = None):
    try:
        insights = supabase_service.get_goal_insights(user_id, goal_id)
        return {"success": True, "data": insights}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/{goal_id}/insights")
def get_goal_insights_by_goal(goal_id: str):
    try:
        insights = supabase_service.get_goal_insights(None, goal_id)
        return {"success": True, "data": insights}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/asset-allocation/{user_id}/{goal_id}")
def get_asset_allocation(user_id: str, goal_id: str):
    try:
        result = service.get_asset_allocation(user_id, goal_id)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{goal_id}/what-if")
def run_what_if(goal_id: str, data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id:
            raise HTTPException(status_code=400, detail="user_id required")
        result = service.run_what_if(goal_id, user_id, data)
        return {"success": True, "data": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{goal_id}/acceleration")
def run_acceleration(goal_id: str, data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        extra_sip = float(data.get("extra_sip", 5000))
        if not user_id:
            raise HTTPException(status_code=400, detail="user_id required")
        result = service.run_acceleration(goal_id, user_id, extra_sip)
        return {"success": True, "data": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{goal_id}/delay-impact")
def run_delay_impact(goal_id: str, data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        delay_years = int(data.get("delay_years", 1))
        if not user_id:
            raise HTTPException(status_code=400, detail="user_id required")
        result = service.run_delay_impact(goal_id, user_id, delay_years)
        return {"success": True, "data": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/{goal_id}")
def update_goal(goal_id: str, data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id:
            raise HTTPException(status_code=400, detail="user_id required")
        goal_data = {k: v for k, v in data.items() if k in ("name", "goal_type", "target_amount", "current_amount", "current_savings", "target_date", "category", "monthly_contribution", "priority", "risk_profile", "notes")}
        result = service.update_goal_and_recalculate(goal_id, goal_data, user_id)
        return {"success": True, "data": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{goal_id}")
def delete_goal(goal_id: str):
    try:
        result = service.delete_goal_cascade(goal_id)
        return {"success": True, "data": {"deleted": result}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{goal_id}/health-score")
def get_goal_health_score(goal_id: str):
    try:
        result = supabase_service.get_goal_health_score(goal_id)
        if result and result.get("data"):
            return {"success": True, "data": result["data"]}
        return {"success": True, "data": None}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{goal_id}/risk-analysis")
def get_goal_risk_analysis(goal_id: str):
    try:
        result = supabase_service.get_goal_risk_analysis(goal_id)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{goal_id}/roadmap")
def get_goal_roadmap(goal_id: str):
    try:
        result = supabase_service.get_goal_roadmap(goal_id)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/multi-optimize")
def multi_goal_optimize(data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id:
            raise HTTPException(status_code=400, detail="user_id required")
        result = service.multi_goal_optimizer(user_id)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{goal_id}/regenerate")
def regenerate_goal_data(goal_id: str, data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id:
            raise HTTPException(status_code=400, detail="user_id required")
        result = service.regenerate_goal_cascade(goal_id, user_id)
        return {"success": True, "data": result}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/allocation/{user_id}/{goal_id}")
def get_allocation_data(user_id: str, goal_id: str):
    try:
        result = service.get_allocation_data(user_id, goal_id)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/health")
def goal_tables_health():
    """Check if all goal-related tables exist and have proper schema."""
    try:
        tables = [
            "goal_profiles", "goal_projections", "goal_recommendations", "goal_insights",
            "goal_health_history", "ai_goal_coach", "goal_alerts", "goal_milestones",
            "goal_simulations", "goal_stress_tests", "monte_carlo_results", "goal_activity_log",
            "goal_dependencies", "life_events", "goal_optimizer_results", "goal_optimizer_allocations",
        ]
        results = {}
        for table in tables:
            try:
                supabase_service._client.table(table).select("id").limit(1).execute()
                results[table] = "ok"
            except Exception as e:
                results[table] = f"missing: {str(e)[:50]}"
        return {"success": True, "data": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/{goal_id}/generate/analysis")
def api_generate_goal_analysis(goal_id: str, data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id: raise HTTPException(400, detail="user_id required")
        result = service.generate_goal_analysis(goal_id, user_id)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/init-tables")
def init_goal_tables():
    """Force initialize all goal-related tables."""
    try:
        supabase_service._init_goal_tables()
        return {"success": True, "message": "Goal tables initialized"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/fix-schema")
def fix_goal_schema():
    """Add missing columns to goal-related tables."""
    try:
        result = supabase_service._fix_missing_columns()
        return {"success": True, "fixed": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# INDIVIDUAL GENERATION ENDPOINTS (for auto-recovery)
# =====================================================

@router.post("/{goal_id}/generate/projections")
def api_generate_projections(goal_id: str, data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id: raise HTTPException(400, detail="user_id required")
        result = service.generate_goal_projections(goal_id, user_id)
        return {"success": True, "data": {"count": len(result)}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{goal_id}/generate/recommendations")
def api_generate_recommendations(goal_id: str, data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id: raise HTTPException(400, detail="user_id required")
        result = service.generate_goal_recommendations(goal_id, user_id)
        return {"success": True, "data": {"count": len(result)}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{goal_id}/generate/insights")
def api_generate_insights(goal_id: str, data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id: raise HTTPException(400, detail="user_id required")
        result = service.generate_goal_insights(goal_id, user_id)
        return {"success": True, "data": {"count": len(result)}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{goal_id}/generate/health-score")
def api_generate_health_score(goal_id: str, data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id: raise HTTPException(400, detail="user_id required")
        result = service.generate_goal_health_score(goal_id, user_id)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{goal_id}/generate/risk-analysis")
def api_generate_risk_analysis(goal_id: str, data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id: raise HTTPException(400, detail="user_id required")
        result = service.generate_goal_risk_analysis(goal_id, user_id)
        return {"success": True, "data": {"count": len(result)}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{goal_id}/generate/roadmap")
def api_generate_roadmap(goal_id: str, data: dict = Body(...)):
    try:
        user_id = data.get("user_id", "")
        if not user_id: raise HTTPException(400, detail="user_id required")
        result = service.generate_goal_roadmap(goal_id, user_id)
        return {"success": True, "data": {"count": len(result)}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/{goal_id}/generate/all")
def api_generate_all(goal_id: str, data: dict = Body(...)):
    """Regenerate ALL goal data for a goal (full cascade)."""
    try:
        user_id = data.get("user_id", "")
        if not user_id: raise HTTPException(400, detail="user_id required")
        result = service.regenerate_goal_cascade(goal_id, user_id)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# PORTFOLIO CHANGE TRIGGER (recalculate all goal data)
# =====================================================

@router.post("/portfolio-changed/{user_id}")
def on_portfolio_changed(user_id: str):
    """Call this when portfolio holdings change. Recalculates all goals."""
    try:
        from backend.services.goal_intelligence_service import goal_intelligence_service as _intel
        goals = supabase_service.get_goals(user_id)
        if not goals:
            return {"success": True, "data": {"message": "No goals to recalculate"}}

        results = []
        for g in goals:
            goal_id = g["id"]
            logger.info(f"[PORTFOLIO_CHANGE] Recalculating goal={goal_id}")
            try:
                # Re-run all cascade + intelligence
                cascade_result = service.regenerate_goal_cascade(goal_id, user_id)
                intel_result = _intel.generate_all_intelligence(goal_id, user_id)
                results.append({
                    "goal_id": goal_id,
                    "cascade": cascade_result,
                    "intelligence": intel_result,
                })
                logger.info(f"[PORTFOLIO_CHANGE] Done with goal={goal_id}")
            except Exception as e:
                logger.error(f"[PORTFOLIO_CHANGE] Failed for goal={goal_id}: {e}")
                results.append({"goal_id": goal_id, "error": str(e)})

        return {"success": True, "data": {"goals_recalculated": len(results), "results": results}}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# REGENERATE ENHANCED INTELLIGENCE ONLY
# =====================================================

@router.post("/{goal_id}/regenerate-intelligence")
def api_regenerate_intelligence(goal_id: str, data: dict = Body(...)):
    """Regenerate only the enhanced intelligence tables (health history, AI coach, etc.)."""
    try:
        from backend.services.goal_intelligence_service import goal_intelligence_service as _intel
        user_id = data.get("user_id", "")
        if not user_id: raise HTTPException(400, detail="user_id required")
        result = _intel.generate_all_intelligence(goal_id, user_id)
        return {"success": True, "data": {
            "goal_id": goal_id,
            "generated": result.get("generated", []),
            "errors": result.get("errors", []),
            "has_errors": len(result.get("errors", [])) > 0,
        }}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
