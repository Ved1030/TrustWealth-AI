# backend/routes/trust_routes.py

from fastapi import APIRouter, HTTPException
from backend.services.trust_service import TrustService
from utils.logger import LoggerManager


# =====================================================
# LOGGER
# =====================================================

logger = LoggerManager.get_logger("TrustRoutes")


# =====================================================
# ROUTER
# =====================================================

router = APIRouter(
    prefix="/trust",
    tags=["Trust"]
)


# =====================================================
# SERVICE INSTANCE
# =====================================================

service = TrustService()


# =====================================================
# TRUST SCORE ENDPOINT
# =====================================================

@router.get("/{symbol}")
def get_trust(symbol: str):

    try:

        logger.info(f"Trust score requested for {symbol}")

        result = service.calculate(symbol)

        # Ensure frontend-safe response format
        return {
            "success": True,
            "data": {
                "symbol": symbol,
                "trust_score": result.get("trust_score", 0),
                "confidence": result.get("confidence", 0),
                "risk_level": result.get("risk_level", "UNKNOWN")
            }
        }

    except Exception as e:

        logger.error(f"Trust score error for {symbol}: {str(e)}")

        raise HTTPException(
            status_code=500,
            detail=f"Trust score calculation failed: {str(e)}"
        )
