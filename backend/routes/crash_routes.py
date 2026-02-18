# backend/routes/crash_routes.py

from fastapi import APIRouter, HTTPException
from backend.services.crash_service import CrashService
from utils.logger import LoggerManager


# =====================================================
# LOGGER
# =====================================================

logger = LoggerManager.get_logger("CrashRoutes")


# =====================================================
# ROUTER
# =====================================================

router = APIRouter(
    prefix="/crash",
    tags=["Crash"]
)


# =====================================================
# SERVICE INSTANCE
# =====================================================

service = CrashService()


# =====================================================
# CRASH PROBABILITY ENDPOINT
# =====================================================

@router.get("/{symbol}")
def get_crash_probability(symbol: str):

    try:

        logger.info(f"Crash probability requested for {symbol}")

        result = service.predict(symbol)

        # Ensure frontend-safe response
        return {
            "success": True,
            "data": {
                "symbol": symbol,
                "crash_probability": result.get("crash_probability", 0),
                "crash_risk": result.get("crash_risk", "LOW"),
                "confidence": result.get("confidence", 0)
            }
        }

    except Exception as e:

        logger.error(f"Crash prediction failed for {symbol}: {str(e)}")

        raise HTTPException(
            status_code=500,
            detail=f"Crash prediction failed: {str(e)}"
        )
