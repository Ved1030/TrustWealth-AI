import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data_layer.stock_fetcher import StockFetcher
from data_layer.data_cleaner import DataCleaner


fetcher = StockFetcher()

cleaner = DataCleaner()

df = fetcher.fetch_stock_data("AAPL")

cleaned_df = cleaner.clean_stock_data(df)

print(cleaned_df.head())
