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

from ai_engine.health_score import HealthScoreEngine


fetcher = StockFetcher()

cleaner = DataCleaner()

engineer = FeatureEngineer()

health_engine = HealthScoreEngine()


symbol = "RELIANCE.NS"

df = fetcher.fetch_stock_data(symbol)

cleaned = cleaner.clean_stock_data(df)

features = engineer.generate_features(cleaned)


health_report = health_engine.calculate_health_score(
    features
)


print("\nHealth Score Report:\n")

print(health_report)
