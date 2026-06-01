from fastapi import APIRouter, HTTPException, Body
from backend.services.supabase_service import supabase_service

router = APIRouter(prefix="/conversations", tags=["Conversations"])


@router.get("/{user_id}")
def get_conversations(user_id: str, limit: int = 50):
    history = supabase_service.get_conversation_history(user_id, limit)
    return {"success": True, "data": history, "count": len(history)}


@router.post("/")
def save_message(data: dict = Body(...)):
    user_id = data.get("user_id", "")
    role = data.get("role", "")
    content = data.get("content", "")
    metadata = data.get("metadata", {})
    if not user_id or not role or not content:
        raise HTTPException(status_code=400, detail="user_id, role, and content are required")
    if role not in ("user", "assistant"):
        raise HTTPException(status_code=400, detail="role must be 'user' or 'assistant'")
    result = supabase_service.save_conversation_message(user_id, role, content, metadata)
    if not result:
        raise HTTPException(status_code=500, detail="Failed to save message")
    return {"success": True, "data": result}
