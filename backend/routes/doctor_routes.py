"""
AI Doctor Routes — powered by PortfolioIntelligenceEngine.

Endpoints:
- POST /doctor/chat/{user_id}       — AI Doctor conversation
- GET  /doctor/snapshot/{user_id}    — Get User Financial Snapshot
- GET  /doctor/context/{user_id}     — Get full context for UI
- GET  /doctor/history/{user_id}     — Get conversation history
- POST /doctor/clear/{user_id}       — Clear conversation history
- GET  /doctor/specialists           — List available specialists
"""

import logging
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from backend.services.doctor_orchestrator import orchestrator

logger = logging.getLogger("DoctorRoutes")

router = APIRouter(
    prefix="/doctor",
    tags=["AI Doctor"],
)


class ChatRequest(BaseModel):
    message: str


# =====================================================
# POST /doctor/chat/{user_id} — AI Doctor Conversation
# =====================================================

@router.post("/chat/{user_id}")
def doctor_chat(user_id: str, req: ChatRequest):
    """
    Chat with the AI Doctor.
    Routes your question to the right specialist.
    All responses are backed by calculated metrics from the Portfolio Intelligence Engine.
    """
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id is required")
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message is required")

    try:
        result = orchestrator.chat(user_id, req.message)
        return result
    except Exception as e:
        logger.error(f"[DOCTOR] Chat failed for user={user_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# GET /doctor/snapshot/{user_id} — User Financial Snapshot
# =====================================================

@router.get("/snapshot/{user_id}")
def get_financial_snapshot(user_id: str):
    """
    Get the User Financial Snapshot — all calculated metrics.
    This is the core data that powers the AI Doctor UI.
    """
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id is required")

    try:
        result = orchestrator.get_snapshot(user_id)
        return result
    except Exception as e:
        logger.error(f"[DOCTOR] Snapshot failed for user={user_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# GET /doctor/context/{user_id} — Full Context for UI
# =====================================================

@router.get("/context/{user_id}")
def get_doctor_context(user_id: str):
    """
    Get full context for the AI Doctor UI.
    Returns all scores, summaries, action center, and specialist list.
    This is the primary data endpoint for the Portfolio Doctor dashboard.
    """
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id is required")

    try:
        result = orchestrator.get_context(user_id)
        return result
    except Exception as e:
        logger.error(f"[DOCTOR] Context failed for user={user_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# GET /doctor/history/{user_id} — Conversation History
# =====================================================

@router.get("/history/{user_id}")
def get_conversation_history(user_id: str):
    """Get AI Doctor conversation history for a user."""
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id is required")

    try:
        history = orchestrator.get_history(user_id)
        return {"success": True, "data": history, "count": len(history)}
    except Exception as e:
        logger.error(f"[DOCTOR] History failed for user={user_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# POST /doctor/clear/{user_id} — Clear Conversation
# =====================================================

@router.post("/clear/{user_id}")
def clear_conversation(user_id: str):
    """Clear AI Doctor conversation history for a user."""
    if not user_id:
        raise HTTPException(status_code=400, detail="user_id is required")

    try:
        orchestrator.clear_history(user_id)
        return {"success": True, "message": "Conversation history cleared"}
    except Exception as e:
        logger.error(f"[DOCTOR] Clear failed for user={user_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# GET /doctor/specialists — List Specialists
# =====================================================

@router.get("/specialists")
def list_specialists():
    """List all available AI Doctor specialists."""
    from backend.services.doctor_specialists import ALL_SPECIALISTS
    specialists = [
        {
            "id": sid,
            "name": spec.name,
            "description": _get_specialist_description(sid),
        }
        for sid, spec in ALL_SPECIALISTS.items()
    ]
    return {"success": True, "data": specialists}


def _get_specialist_description(specialist_id: str) -> str:
    descriptions = {
        "portfolio": "Overall portfolio health analysis",
        "goal": "Goal achievement tracking and recommendations",
        "retirement": "Retirement readiness assessment",
        "risk": "Portfolio risk factor analysis",
        "diversification": "Portfolio diversification analysis",
        "wealth": "Holistic wealth building guidance",
        "tax": "Tax efficiency analysis",
        "emergency_fund": "Emergency fund adequacy assessment",
        "market": "Market condition analysis",
        "crash": "Portfolio crash impact simulation",
        "goal_optimizer": "Multi-goal SIP optimization",
    }
    return descriptions.get(specialist_id, "Portfolio intelligence analysis")
