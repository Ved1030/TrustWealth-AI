import sys
import os

sys.path.append(
    os.path.abspath(
        os.path.join(
            os.path.dirname(__file__),
            ".."
        )
    )
)

from data_layer.stock_fetcher import StockFetcher
from data_layer.data_cleaner import DataCleaner
from data_layer.feature_engineering import FeatureEngineer

from ai_engine.anomaly_detector import AnomalyDetector


fetcher = StockFetcher()
cleaner = DataCleaner()
engineer = FeatureEngineer()

detector = AnomalyDetector()


symbol = "RELIANCE.NS"

df = fetcher.fetch_stock_data(symbol)

cleaned = cleaner.clean_stock_data(df)

features = engineer.generate_features(cleaned)


result = detector.detect_anomalies(features)


print("\nAnomaly Detection Report:\n")

print(result)
