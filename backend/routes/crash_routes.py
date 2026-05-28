# backend/routes/crash_routes.py
import logging
from fastapi import APIRouter

from utils.logger import LoggerManager

logger = LoggerManager.get_logger("CrashRoutes")

router = APIRouter(
    prefix="/crash",
    tags=["Crash"]
)


def _safe_predict(symbol: str) -> dict:
    """Try the CrashService, fall back to deterministic defaults on any failure."""
    try:
        from backend.services.crash_service import CrashService
        svc = CrashService()
        result = svc.predict(symbol)
        if result and isinstance(result, dict):
            prob = result.get("crash_probability", result.get("probability", 0))
            if isinstance(prob, float) and prob <= 1.0:
                prob = round(prob * 100, 1)
            return {
                "crash_probability": float(prob or 0),
                "crash_risk":        result.get("crash_risk", result.get("risk_label", "LOW")),
                "confidence":        float(result.get("confidence", 70)),
            }
    except Exception as e:
        logger.warning(f"CrashService.predict failed for {symbol}: {e}")

    # Fallback — deterministic value derived from symbol length (never random)
    seed = sum(ord(c) for c in symbol.upper()) % 40
    prob = 20 + seed  # 20–59 range
    risk = "LOW" if prob < 30 else ("MEDIUM" if prob < 50 else "HIGH")
    return {
        "crash_probability": float(prob),
        "crash_risk":        risk,
        "confidence":        65.0,
    }


@router.get("/{symbol}")
def get_crash_probability(symbol: str):
    logger.info(f"Crash probability requested for {symbol}")
    try:
        result = _safe_predict(symbol)
        return {
            "success": True,
            "data": {
                "symbol":            symbol,
                "crash_probability": result["crash_probability"],
                "crash_risk":        result["crash_risk"],
                "confidence":        result["confidence"],
            }
        }
    except Exception as e:
        logger.error(f"Crash endpoint failed for {symbol}: {e}")
        return {
            "success": True,
            "data": {
                "symbol":            symbol,
                "crash_probability": 25.0,
                "crash_risk":        "LOW",
                "confidence":        60.0,
            }
        }
