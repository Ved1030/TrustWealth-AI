from fastapi import APIRouter, Query
from utils.logger import LoggerManager
from backend.services.search_resolution_service import service as search_service

logger = LoggerManager.get_logger("SearchRoutes")

router = APIRouter(prefix="/search", tags=["Search"])


@router.get("")
def search(query: str = Query(..., description="Company name or symbol")):
    logger.info(f"Search requested: {query}")
    try:
        result = search_service.resolve(query)
        return result
    except Exception as e:
        logger.error(f"Search failed for {query}: {str(e)}")
        return {"success": False, "message": str(e)}


@router.get("/suggestions")
def suggestions(query: str = Query("", description="Partial query for autocomplete")):
    try:
        results = search_service.autocomplete(query, limit=8)
        return {"success": True, "query": query, "suggestions": results}
    except Exception as e:
        logger.error(f"Suggestions failed for {query}: {str(e)}")
        return {"success": False, "query": query, "suggestions": []}
