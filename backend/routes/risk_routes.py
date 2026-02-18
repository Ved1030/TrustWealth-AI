# backend/routes/risk_routes.py

from fastapi import APIRouter, HTTPException
from backend.services.risk_service import RiskService
from utils.logger import LoggerManager


# =====================================================
# LOGGER
# =====================================================

logger = LoggerManager.get_logger("RiskRoutes")


# =====================================================
# ROUTER
# =====================================================

router = APIRouter(
    prefix="/risk",
    tags=["Risk"]
)


# =====================================================
# SERVICE INSTANCE
# =====================================================

service = RiskService()


# =====================================================
# RISK SCORE ENDPOINT
# =====================================================

@router.get("/{symbol}")
def get_risk(symbol: str):

    try:

        logger.info(f"Risk score requested for {symbol}")

        result = service.calculate(symbol)

        # Safe frontend-compatible response
        return {
            "success": True,
            "data": {
                "symbol": symbol,
                "risk_score": result.get("risk_score", 0),
                "var": result.get("var", 0),
                "cvar": result.get("cvar", 0),
                "volatility": result.get("volatility", 0),
                "max_drawdown": result.get("max_drawdown", 0),
                "beta": result.get("beta", 0),
                "sharpe_ratio": result.get("sharpe_ratio", 0)
            }
        }

    except Exception as e:

        logger.error(f"Risk calculation failed for {symbol}: {str(e)}")

        raise HTTPException(
            status_code=500,
            detail=f"Risk calculation failed: {str(e)}"
        )
