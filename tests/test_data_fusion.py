import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data_layer.stock_fetcher import StockFetcher
from data_layer.news_fetcher import NewsFetcher
from data_layer.data_cleaner import DataCleaner
from data_layer.data_validator import DataValidator
from data_layer.data_fusion import DataFusion


# Initialize components
fetcher = StockFetcher()
news_fetcher = NewsFetcher()
cleaner = DataCleaner()
validator = DataValidator()
fusion = DataFusion()


# Fetch data
stock_df = fetcher.fetch_stock_data("AAPL")
cleaned_df = cleaner.clean_stock_data(stock_df)

news_df = news_fetcher.fetch_news("AAPL", limit=5)

validation_report = validator.validate_stock_data(cleaned_df)


# Fuse data
fused_df = fusion.fuse_stock_and_news(
    cleaned_df,
    news_df,
    validation_report
)

print(fused_df.head())
