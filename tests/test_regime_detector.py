import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data_layer.stock_fetcher import StockFetcher
from data_layer.data_cleaner import DataCleaner
from data_layer.feature_engineering import FeatureEngineer
from ai_engine.regime_detector import RegimeDetector


fetcher = StockFetcher()
cleaner = DataCleaner()
engineer = FeatureEngineer()
detector = RegimeDetector()

df = fetcher.fetch_stock_data("RELIANCE.NS")

cleaned = cleaner.clean_stock_data(df)

features = engineer.generate_features(cleaned)

result = detector.detect_regime(features)

print("\nRegime Result:")
print(result)
