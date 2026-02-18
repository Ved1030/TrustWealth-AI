import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data_layer.stock_fetcher import StockFetcher
from data_layer.data_cleaner import DataCleaner
from data_layer.data_validator import DataValidator


fetcher = StockFetcher()
cleaner = DataCleaner()
validator = DataValidator()

df = fetcher.fetch_stock_data("AAPL")

cleaned_df = cleaner.clean_stock_data(df)

report = validator.validate_stock_data(cleaned_df)

print("\nValidation Report:")
print(report)
