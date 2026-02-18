import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data_layer.stock_fetcher import StockFetcher


fetcher = StockFetcher()

df = fetcher.fetch_stock_data("AAPL")

print(df.head())
