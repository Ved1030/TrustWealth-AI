# backend/services/goal_service.py

from data_layer.stock_fetcher import StockFetcher
from data_layer.feature_engineering import FeatureEngineer

from ai_engine.goal_engine import GoalEngine


class GoalService:

    def __init__(self):

        self.fetcher = StockFetcher()

        self.feature_engineer = FeatureEngineer()

        self.engine = GoalEngine()

    def generate_portfolio(

        self,

        symbol: str,

        investment_amount: float,

        goal_amount: float,

        years: int

    ):

        df = self.fetcher.fetch_stock_data(symbol)

        df = self.feature_engineer.generate_features(df)

        result = self.engine.analyze_goal(

            symbol,

            df,

            investment_amount,

            years,

            goal_amount

        )

        return result
