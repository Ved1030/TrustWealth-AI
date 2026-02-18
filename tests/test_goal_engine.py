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

from ai_engine.goal_engine import GoalEngine


fetcher = StockFetcher()
cleaner = DataCleaner()
engineer = FeatureEngineer()

goal_engine = GoalEngine()


symbol = "RELIANCE.NS"

df = fetcher.fetch_stock_data(symbol)

cleaned = cleaner.clean_stock_data(df)

features = engineer.generate_features(cleaned)


# Example with target amount

report = goal_engine.analyze_goal(

    symbol=symbol,

    price_data=features,

    investment_amount=100000,

    time_horizon_years=5,

    target_amount=600000

)

print("\nGoal Analysis Report:\n")

print(report)
