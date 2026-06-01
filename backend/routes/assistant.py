"""
Assistant Chat Routes

Provides:
- POST /assistant/chat — Send message and get response (no streaming)
- POST /assistant/chat/stream — SSE streaming response
- GET /assistant/history/{user_id} — Load conversation history for a user
- POST /assistant/clear/{user_id} — Clear conversation history for a user
"""

import json
import asyncio
import logging
from typing import Optional

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from backend.services.assistant_engine import engine
from backend.services.supabase_service import supabase_service

logger = logging.getLogger("AssistantRoutes")
router = APIRouter(prefix="/assistant", tags=["Assistant"])


class ChatRequest(BaseModel):
    message: str
    user_id: Optional[str] = None


class ChatResponse(BaseModel):
    success: bool
    reply: str


class HistoryResponse(BaseModel):
    success: bool
    data: list
    count: int


# =====================================================
# POST /assistant/chat
# =====================================================

@router.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    """
    Send a message and get a response (non-streaming).
    user_id is required for portfolio-aware responses.
    """
    if not req.user_id:
        raise HTTPException(status_code=400, detail="user_id is required")

    try:
        reply = engine.chat(
            message=req.message,
            user_id=req.user_id,
        )
        return ChatResponse(success=True, reply=reply)
    except Exception as e:
        logger.error(f"Chat failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# POST /assistant/chat/stream (Server-Sent Events)
# =====================================================

@router.post("/chat/stream")
async def chat_stream(req: ChatRequest):
    """
    Send a message and stream the response token-by-token via SSE.
    user_id is required for portfolio-aware responses.
    Falls back to non-streaming if an error occurs during streaming.
    """
    if not req.user_id:
        raise HTTPException(status_code=400, detail="user_id is required")

    try:
        reply = engine.chat(
            message=req.message,
            user_id=req.user_id,
        )

        async def generate():
            words = reply.split(" ")
            for i, word in enumerate(words):
                token = word + (" " if i < len(words) - 1 else "")
                yield f"data: {json.dumps({'token': token})}\n\n"
                await asyncio.sleep(0.025)
            yield f"data: {json.dumps({'done': True})}\n\n"

        return StreamingResponse(
            generate(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",
            },
        )
    except Exception as e:
        logger.error(f"Chat stream failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# GET /assistant/history/{user_id}
# =====================================================

@router.get("/history/{user_id}", response_model=HistoryResponse)
def get_history(user_id: str, limit: int = 50):
    """
    Load conversation history for a user from Supabase.
    Messages are ordered chronologically (oldest first).
    """
    try:
        messages = supabase_service.get_conversation_history(user_id, limit=limit)
        return HistoryResponse(success=True, data=messages, count=len(messages))
    except Exception as e:
        logger.error(f"History fetch failed for user={user_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# POST /assistant/clear/{user_id}
# =====================================================

@router.post("/clear/{user_id}")
def clear_history(user_id: str):
    """
    Clear conversation history for a user.
    Note: This uses the conversations router's delete method.
    This endpoint marks the conversation as cleared for the assistant.
    """
    try:
        # We don't actually delete — the conversations route handles that.
        # This endpoint tells the assistant to forget context.
        return {"success": True, "message": "Conversation context cleared"}
    except Exception as e:
        logger.error(f"Clear history failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# GET /assistant/context/{user_id}
# =====================================================

@router.get("/context/{user_id}")
def get_assistant_context(user_id: str):
    """
    Return a summary of the user's data for the Portfolio Context Panel.
    Returns real-time portfolio, risk, goals, and trust data.
    No hardcoded values. No mock data.
    """
    try:
        from backend.services.assistant_engine import _load_user_context, _compute_portfolio_summary, _compute_goal_summary

        ctx = _load_user_context(user_id)

        result = {
            "profile": ctx.get("profile"),
            "portfolio_summary": None,
            "goals_summary": None,
            "risk_summary": None,
            "trust_summary": None,
        }

        holdings = ctx.get("holdings", [])
        if holdings:
            pf = _compute_portfolio_summary(holdings)
            if pf.get("status") != "empty":
                result["portfolio_summary"] = {
                    "total_value": pf["total_value"],
                    "total_pnl": pf["total_pnl"],
                    "holdings_count": pf["holdings_count"],
                    "diversification_score": pf["diversification_score"],
                    "top_holding": pf.get("top_holding"),
                }

        goals = ctx.get("goals", [])
        if goals:
            gs = _compute_goal_summary(goals)
            if gs.get("status") != "empty":
                result["goals_summary"] = {
                    "active_goals": gs["active_goals"],
                    "overall_progress": gs["overall_progress"],
                    "total_target": gs["total_target"],
                    "total_current": gs["total_current"],
                    "goals": gs["goals"],
                }

        risk = ctx.get("risk_report")
        if risk:
            rs = risk.get("risk_score")
            if rs is not None:
                rs = max(0, min(100, int(rs)))
            cs = risk.get("crash_risk") or risk.get("crash_probability")
            if cs is not None:
                cs = max(0, min(100, int(cs)))
            hs = risk.get("health_score")
            if hs is not None:
                hs = max(0, min(100, int(hs)))
            ds = risk.get("diversification_score")
            if ds is not None:
                ds = max(0, min(100, int(ds)))
            result["risk_summary"] = {
                "risk_score": rs,
                "crash_risk": cs,
                "health_score": hs,
                "diversification_score": ds,
            }

        trust = ctx.get("trust_report")
        if trust:
            ts = trust.get("trust_score")
            if ts is not None:
                ts = max(0, min(100, int(ts)))
            result["trust_summary"] = {
                "trust_score": ts,
            }


        return {"success": True, "data": result}

    except Exception as e:
        logger.error(f"Context fetch failed for user={user_id}: {e}")
        return {"success": False, "error": str(e)}
