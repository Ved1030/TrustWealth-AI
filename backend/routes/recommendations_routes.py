from fastapi import APIRouter, Query, HTTPException
from typing import Optional
from utils.logger import LoggerManager
from backend.services.recommendations_service import (
    get_recommendations,
    get_top_picks,
    get_conviction_picks,
    compare_symbols,
    get_themes,
    get_accuracy,
)

logger = LoggerManager.get_logger("RecommendationsRoutes")

router = APIRouter(prefix="/recommendations", tags=["Recommendations"])


@router.get("")
def list_recommendations(
    recommendation: Optional[str] = Query(None),
    sector: Optional[str] = Query(None),
    risk_level: Optional[str] = Query(None),
    exchange: Optional[str] = Query(None),
    sort_by: Optional[str] = Query("confidence"),
    sort_order: Optional[str] = Query("desc"),
):
    filters = {k: v for k, v in locals().items() if v is not None and k not in ("sort_by", "sort_order")}
    filters["sort_by"] = sort_by
    filters["sort_order"] = sort_order
    try:
        results = get_recommendations(filters)
        return {"success": True, "count": len(results), "data": results}
    except Exception as e:
        logger.error(f"Recommendations list failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/top")
def top_picks(limit: int = Query(6)):
    try:
        results = get_top_picks(limit)
        return {"success": True, "count": len(results), "data": results}
    except Exception as e:
        logger.error(f"Top picks failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/conviction")
def conviction_picks():
    try:
        results = get_conviction_picks()
        return {"success": True, "data": results}
    except Exception as e:
        logger.error(f"Conviction picks failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/compare")
def compare(symbol_a: str = Query(...), symbol_b: str = Query(...)):
    try:
        result = compare_symbols(symbol_a.upper(), symbol_b.upper())
        if not result.get("success"):
            raise HTTPException(status_code=404, detail=result.get("message"))
        return {"success": True, "data": result}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Compare failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/themes")
def themes():
    try:
        results = get_themes()
        return {"success": True, "count": len(results), "data": results}
    except Exception as e:
        logger.error(f"Themes failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/accuracy")
def accuracy():
    try:
        result = get_accuracy()
        return {"success": True, "data": result}
    except Exception as e:
        logger.error(f"Accuracy failed: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))
