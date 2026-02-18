import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from data_layer.news_fetcher import NewsFetcher


fetcher = NewsFetcher()

df = fetcher.fetch_news("AAPL", limit=5)

print(df.columns)
print(df.head())
