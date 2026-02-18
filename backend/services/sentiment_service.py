# backend/services/sentiment_service.py

from ai_engine.sentiment_engine import SentimentEngine


class SentimentService:

    def __init__(self):
        self.engine = SentimentEngine()

    def analyze_symbol(self, symbol: str) -> dict:
        """
        Analyze sentiment for stock symbol
        """

        result = self.engine.analyze(symbol)

        return {
            "symbol": symbol,
            "sentiment_score": result["sentiment_score"],
            "sentiment_label": result["sentiment_label"],
            "confidence": result["confidence"]
        }
