from fastapi import APIRouter
from typing import List
from utils.logger import LoggerManager
from backend.services.sentiment_service import service
from data_layer.symbol_resolver import SymbolResolver
from data_layer.realtime_fetcher import NSE_TOP

logger = LoggerManager.get_logger("SentimentRoutes")

router = APIRouter(prefix="/sentiment", tags=["Sentiment"])

TRENDING_SYMBOLS = NSE_TOP[:10]


@router.get("/{symbol}")
def analyze_sentiment(symbol: str):
    logger.info(f"Sentiment requested for {symbol}")
    try:
        result = service.analyze_symbol(symbol)
        return result
    except Exception as e:
        logger.error(f"Sentiment route error for {symbol}: {str(e)}")
        return {
            "success": False,
            "symbol": symbol,
            "sentiment_score": 50,
            "sentiment_label": "Neutral",
            "confidence": 0,
            "message": str(e),
        }


@router.get("/trending")
def get_trending_sentiment():
    logger.info("Trending sentiment requested")
    try:
        result = service.get_trending_sentiment(TRENDING_SYMBOLS)
        return result
    except Exception as e:
        logger.error(f"Trending sentiment error: {str(e)}")
        return {
            "success": False,
            "market_sentiment": 50,
            "market_label": "Neutral",
            "data": [],
        }


@router.get("/market/overview")
def get_market_sentiment_overview():
    logger.info("Market sentiment overview requested")
    try:
        result = service.get_trending_sentiment(TRENDING_SYMBOLS)
        return result
    except Exception as e:
        logger.error(f"Market sentiment overview error: {str(e)}")
        return {
            "success": False,
            "market_sentiment": 50,
            "market_label": "Neutral",
            "data": [],
        }
