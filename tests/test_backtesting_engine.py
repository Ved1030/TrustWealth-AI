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

from ai_engine.backtesting_engine import BacktestingEngine


fetcher = StockFetcher()
cleaner = DataCleaner()
engineer = FeatureEngineer()

backtest_engine = BacktestingEngine()


symbol = "RELIANCE.NS"

df = fetcher.fetch_stock_data(symbol)

cleaned = cleaner.clean_stock_data(df)

features = engineer.generate_features(cleaned)


result = backtest_engine.run_backtest(
    symbol,
    features,
    initial_capital=100000
)


print("\nBacktesting Report:\n")

print(result)
