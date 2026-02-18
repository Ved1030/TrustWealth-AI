import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data_layer.stock_fetcher import StockFetcher
from data_layer.data_cleaner import DataCleaner
from data_layer.feature_engineering import FeatureEngineer
from ai_engine.risk_engine import RiskEngine


fetcher = StockFetcher()
cleaner = DataCleaner()
engineer = FeatureEngineer()
risk_engine = RiskEngine()


df = fetcher.fetch_stock_data("AAPL")

cleaned_df = cleaner.clean_stock_data(df)

feature_df = engineer.generate_features(cleaned_df)

risk_report = risk_engine.analyze_risk(feature_df)

print("\nRisk Report:")
print(risk_report)
