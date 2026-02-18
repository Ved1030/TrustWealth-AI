import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data_layer.stock_fetcher import StockFetcher
from data_layer.data_cleaner import DataCleaner
from data_layer.feature_engineering import FeatureEngineer

from ai_engine.recommendation_engine import RecommendationEngine


fetcher = StockFetcher()
cleaner = DataCleaner()
engineer = FeatureEngineer()
engine = RecommendationEngine()


symbol = "RELIANCE.NS"

df = fetcher.fetch_stock_data(symbol)

cleaned = cleaner.clean_stock_data(df)

features = engineer.generate_features(cleaned)

result = engine.generate_recommendation(symbol, features)

print("\nRecommendation Result:")
print(result)
