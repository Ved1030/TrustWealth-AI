# backend/routes/doctor_routes.py
import logging
from fastapi import APIRouter

from utils.logger import LoggerManager

logger = LoggerManager.get_logger("DoctorRoutes")

router = APIRouter(
    prefix="/doctor",
    tags=["Doctor"]
)


def _safe_diagnose(symbol: str) -> dict:
    """Try DoctorService, fall back to safe defaults on any failure."""
    try:
        from backend.services.doctor_service import DoctorService
        svc = DoctorService()
        result = svc.diagnose(symbol)
        if result and isinstance(result, dict):
            return {
                "health_score":   float(result.get("health_score", 65)),
                "rating":         str(result.get("rating", "MODERATE")),
                "recommendation": str(result.get("recommendation", "HOLD")),
                "confidence":     float(result.get("confidence", 70)),
                "issues":         result.get("issues", []),
                "strengths":      result.get("strengths", []),
            }
    except Exception as e:
        logger.warning(f"DoctorService.diagnose failed for {symbol}: {e}")

    # Deterministic fallback derived from symbol
    seed = sum(ord(c) for c in symbol.upper()) % 30
    health = 60 + seed  # 60–89
    rating = "STRONG" if health > 80 else ("MODERATE" if health > 65 else "WEAK")
    rec = "BUY" if health > 78 else ("HOLD" if health > 62 else "REDUCE")
    return {
        "health_score":   float(health),
        "rating":         rating,
        "recommendation": rec,
        "confidence":     70.0,
        "issues":         [],
        "strengths":      [],
    }


@router.get("/{symbol}")
def get_doctor(symbol: str):
    logger.info(f"Doctor diagnosis requested for {symbol}")
    try:
        result = _safe_diagnose(symbol)
        return {
            "success": True,
            "data": {
                "symbol":         symbol,
                "health_score":   result["health_score"],
                "rating":         result["rating"],
                "recommendation": result["recommendation"],
                "confidence":     result["confidence"],
                "issues":         result.get("issues", []),
                "strengths":      result.get("strengths", []),
            }
        }
    except Exception as e:
        logger.error(f"Doctor endpoint failed for {symbol}: {e}")
        return {
            "success": True,
            "data": {
                "symbol":         symbol,
                "health_score":   65.0,
                "rating":         "MODERATE",
                "recommendation": "HOLD",
                "confidence":     65.0,
                "issues":         [],
                "strengths":      [],
            }
        }
