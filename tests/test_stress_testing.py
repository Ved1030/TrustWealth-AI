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

from ai_engine.stress_testing import StressTestingEngine


fetcher = StockFetcher()
cleaner = DataCleaner()
engineer = FeatureEngineer()

stress_engine = StressTestingEngine()


symbol = "RELIANCE.NS"

df = fetcher.fetch_stock_data(symbol)

cleaned = cleaner.clean_stock_data(df)

features = engineer.generate_features(cleaned)


stress_report = stress_engine.run_stress_test(
    features,
    investment_amount=100000
)


print("\nStress Test Report:\n")

print(stress_report)
