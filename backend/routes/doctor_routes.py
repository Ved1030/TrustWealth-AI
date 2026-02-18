# backend/routes/doctor_routes.py

from fastapi import APIRouter, HTTPException
from backend.services.doctor_service import DoctorService
from utils.logger import LoggerManager


# =====================================================
# LOGGER
# =====================================================

logger = LoggerManager.get_logger("DoctorRoutes")


# =====================================================
# ROUTER
# =====================================================

router = APIRouter(
    prefix="/doctor",
    tags=["Doctor"]
)


# =====================================================
# SERVICE INSTANCE
# =====================================================

service = DoctorService()


# =====================================================
# DOCTOR DIAGNOSIS ENDPOINT
# =====================================================

@router.get("/{symbol}")
def get_doctor(symbol: str):

    try:

        logger.info(f"Doctor diagnosis requested for {symbol}")

        result = service.diagnose(symbol)

        # Ensure frontend-safe response format
        return {
            "success": True,
            "data": {
                "symbol": symbol,
                "health_score": result.get("health_score", 0),
                "rating": result.get("rating", "UNKNOWN"),
                "recommendation": result.get("recommendation", "HOLD"),
                "confidence": result.get("confidence", 0)
            }
        }

    except Exception as e:

        logger.error(f"Doctor diagnosis failed for {symbol}: {str(e)}")

        raise HTTPException(
            status_code=500,
            detail=f"Doctor diagnosis failed: {str(e)}"
        )
