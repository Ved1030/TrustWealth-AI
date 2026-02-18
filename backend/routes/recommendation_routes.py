# backend/routes/recommendation_routes.py

from fastapi import APIRouter, HTTPException
from backend.services.recommendation_service import RecommendationService
from utils.logger import LoggerManager


# =====================================================
# LOGGER
# =====================================================

logger = LoggerManager.get_logger("RecommendationRoutes")


# =====================================================
# ROUTER
# =====================================================

router = APIRouter(
    prefix="/recommendation",
    tags=["Recommendation"]
)


# =====================================================
# SERVICE INSTANCE
# =====================================================

service = RecommendationService()


# =====================================================
# GET RECOMMENDATION
# =====================================================

@router.get("/{symbol}")
def get_recommendation(symbol: str):

    try:

        logger.info(f"Recommendation requested for {symbol}")

        result = service.recommend(symbol)

        # Ensure safe response format for frontend
        return {
            "success": True,
            "data": {
                "symbol": symbol,
                "recommendation": result.get("recommendation", "HOLD"),
                "confidence": result.get("confidence", 0),
                "regime": result.get("regime", "UNKNOWN")
            }
        }

    except Exception as e:

        logger.error(f"Recommendation error for {symbol}: {str(e)}")

        raise HTTPException(
            status_code=500,
            detail=f"Recommendation failed: {str(e)}"
        )
