# backend/services/recommendation_service.py

from ai_engine.recommendation_engine import RecommendationEngine
from data_layer.stock_fetcher import StockFetcher
from data_layer.feature_engineering import FeatureEngineer


class RecommendationService:

    def __init__(self):

        self.engine = RecommendationEngine()
        self.fetcher = StockFetcher()
        self.feature_engineer = FeatureEngineer()

    def recommend(self, symbol: str) -> dict:

        df = self.fetcher.fetch_stock_data(symbol)

        df = self.feature_engineer.generate(df)

        result = self.engine.predict(symbol, df)

        return {
            "symbol": symbol,
            "recommendation": result["recommendation"],
            "confidence": result["confidence"]
        }
