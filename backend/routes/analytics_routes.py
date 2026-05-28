from fastapi import APIRouter
from utils.logger import LoggerManager
from backend.services.analytics_service import service as analytics_service

logger = LoggerManager.get_logger("AnalyticsRoutes")

router = APIRouter(prefix="/analytics", tags=["Analytics"])


def normalize_analytics_symbol(symbol: str) -> str:
    s = symbol.strip().upper()
    if s.endswith(".NS") or s.endswith(".BO"):
        return s
    nse_symbols = {
        "RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "SBIN", "ITC",
        "HINDUNILVR", "TATAMOTORS", "MARUTI", "SUNPHARMA", "BAJFINANCE",
        "BHARTIARTL", "ASIANPAINT", "TATASTEEL", "WIPRO", "TECHM",
        "POWERGRID", "NTPC", "KOTAKBANK", "AXISBANK", "NESTLEIND",
        "HCLTECH", "LT", "TITAN", "ULTRACEMCO", "ADANIENT", "ADANIPORTS",
        "BAJAJFINSV", "JSWSTEEL", "INDUSINDBK", "COALINDIA", "GRASIM",
        "DIVISLAB", "DRREDDY", "CIPLA", "APOLLOHOSP", "EICHERMOT",
        "BRITANNIA", "BPCL", "HINDALCO", "SBILIFE", "BAJAJ-AUTO",
        "HEROMOTOCO", "M&M", "SHREECEM", "HDFCLIFE", "TATACONSUM", "UPL",
        "ONGC", "ADANIPORTS", "HCLTECH",
    }
    if s in nse_symbols:
        return s + ".NS"
    return s


@router.get("/{symbol}")
def get_analytics(symbol: str):
    logger.info(f"Analytics requested for {symbol}")
    try:
        resolved = normalize_analytics_symbol(symbol)
        result = analytics_service.get_analytics(resolved)
        return {
            "success": True,
            "data": result,
        }
    except Exception as e:
        logger.error(f"Analytics failed for {symbol}: {str(e)}")
        return {
            "success": False,
            "symbol": symbol,
            "message": str(e),
        }
