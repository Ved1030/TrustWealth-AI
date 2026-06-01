from fastapi import APIRouter, HTTPException, Body
from backend.services.supabase_service import supabase_service

router = APIRouter(prefix="/profile", tags=["Profile"])


@router.put("/{user_id}")
def update_profile(user_id: str, data: dict = Body(...)):
    updates = {}
    for field in ("full_name", "phone_number", "country", "timezone", "subscription_tier", "risk_profile", "investment_experience", "onboarding_completed", "avatar_url"):
        if field in data:
            updates[field] = data[field]
    if not updates:
        raise HTTPException(status_code=400, detail="No valid fields to update")
    result = supabase_service.update_profile(user_id, updates)
    if not result:
        raise HTTPException(status_code=500, detail="Failed to update profile")
    return {"success": True, "data": result}


@router.get("/{user_id}")
def get_profile(user_id: str):
    profile = supabase_service.get_profile(user_id)
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
    return {"success": True, "data": profile}
