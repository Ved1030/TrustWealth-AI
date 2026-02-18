import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data_layer.stock_fetcher import StockFetcher
from data_layer.data_cleaner import DataCleaner
from data_layer.feature_engineering import FeatureEngineer


fetcher = StockFetcher()
cleaner = DataCleaner()
engineer = FeatureEngineer()


df = fetcher.fetch_stock_data("AAPL")

cleaned_df = cleaner.clean_stock_data(df)

feature_df = engineer.generate_features(cleaned_df)

print(feature_df.head())

print("\nColumns:")
print(feature_df.columns)
