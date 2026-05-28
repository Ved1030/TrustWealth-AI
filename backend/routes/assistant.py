import json
import asyncio
import logging
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from backend.services.assistant_engine import AssistantEngine

logger = logging.getLogger("AssistantRoutes")
router = APIRouter(prefix="/assistant", tags=["Assistant"])

engine = AssistantEngine()


class ChatRequest(BaseModel):
    message: str
    session_id: str = "default"
    user_id: Optional[int] = None


class ChatResponse(BaseModel):
    success: bool
    reply: str
    session_id: str


class HistoryResponse(BaseModel):
    success: bool
    data: list


@router.post("/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    try:
        reply = engine.chat(
            message=req.message,
            session_id=req.session_id,
            user_id=req.user_id,
        )
        return ChatResponse(success=True, reply=reply, session_id=req.session_id)
    except Exception as e:
        logger.error(f"Chat failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/chat/stream")
async def chat_stream(req: ChatRequest):
    try:
        async def generate():
            reply = engine.chat(
                message=req.message,
                session_id=req.session_id,
                user_id=req.user_id,
            )
            words = reply.split(" ")
            for i, word in enumerate(words):
                token = word + (" " if i < len(words) - 1 else "")
                yield f"data: {json.dumps({'token': token})}\n\n"
                await asyncio.sleep(0.02)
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


@router.get("/history/{session_id}", response_model=HistoryResponse)
def get_history(session_id: str):
    try:
        messages = engine.get_history(session_id)
        return HistoryResponse(success=True, data=messages)
    except Exception as e:
        logger.error(f"History fetch failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/clear/{session_id}")
def clear_history(session_id: str):
    try:
        engine.clear_history(session_id)
        return {"success": True, "message": "Chat history cleared"}
    except Exception as e:
        logger.error(f"Clear history failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))
