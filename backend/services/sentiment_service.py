from typing import List, Dict
from ai_engine.sentiment_engine import SentimentEngine
from data_layer.symbol_resolver import SymbolResolver
from utils.logger import LoggerManager

logger = LoggerManager.get_logger("SentimentService")


class SentimentService:
    def __init__(self):
        self.engine = SentimentEngine()

    def analyze_symbol(self, symbol: str) -> Dict:
        clean = SymbolResolver.resolve(symbol).split(".")[0]
        logger.info(f"Analyzing sentiment for {symbol} (clean={clean})")
        result = self.engine.analyze(clean)
        return result

    def analyze_symbol_legacy(self, symbol: str) -> Dict:
        clean = SymbolResolver.resolve(symbol).split(".")[0]
        return self.engine.analyze_sentiment(clean)

    def analyze_multiple(self, symbols: List[str]) -> List[Dict]:
        results = []
        for sym in symbols:
            try:
                results.append(self.analyze_symbol(sym))
            except Exception as e:
                logger.warning(f"Sentiment failed for {sym}: {str(e)}")
                results.append(self._empty_result(sym))
        return results

    def get_trending_sentiment(self, symbols: List[str]) -> Dict:
        results = []
        total_score = 0
        count = 0
        for sym in symbols:
            try:
                r = self.analyze_symbol(sym)
                if r.get("success"):
                    results.append(r)
                    total_score += r.get("sentiment_score", 50)
                    count += 1
            except Exception as e:
                logger.warning(f"Trending sentiment failed for {sym}: {str(e)}")
        avg_score = int(round(total_score / count)) if count > 0 else 50
        return {
            "success": True,
            "market_sentiment": avg_score,
            "market_label": self._label(avg_score),
            "symbols_analyzed": count,
            "data": results,
        }

    @staticmethod
    def _label(score: int) -> str:
        if score >= 71:
            return "Strong Bullish"
        if score >= 56:
            return "Bullish"
        if score >= 46:
            return "Neutral"
        if score >= 31:
            return "Slightly Bearish"
        return "Bearish"

    @staticmethod
    def _empty_result(symbol: str) -> Dict:
        return {
            "success": False,
            "symbol": symbol,
            "sentiment_score": 50,
            "sentiment_label": "Neutral",
            "confidence": 0,
            "headline_count": 0,
            "top_headlines": [],
            "source": "unavailable",
        }


service = SentimentService()
