# backend/routes/trust_routes.py

from fastapi import APIRouter, HTTPException, Query
from backend.services.trust_service import TrustService
from backend.services.trust_comparison_service import comparison_service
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
# TRUST COMPARISON (must be before {symbol} catch-all)
# =====================================================

@router.get("/compare")
def get_trust_comparison(symbol_a: str = Query(...), symbol_b: str = Query(...)):
    try:
        result = comparison_service.compare(symbol_a.upper(), symbol_b.upper())
        if not result.get("success"):
            raise HTTPException(status_code=404, detail=result.get("message", "Comparison failed"))
        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Trust comparison failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


# =====================================================
# TRUST SCORE ENDPOINT (catch-all, keep last)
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
