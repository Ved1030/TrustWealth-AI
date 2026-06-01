from fastapi import APIRouter, HTTPException, Body
from backend.services.supabase_service import supabase_service
from backend.services.goal_engine_service import GoalEngineService

router = APIRouter(prefix="/goals", tags=["Goals"])

engine = GoalEngineService()


@router.get("/{user_id}")
def list_goals(user_id: str):
    goals = supabase_service.get_goals(user_id)
    return {"success": True, "data": goals, "count": len(goals)}
