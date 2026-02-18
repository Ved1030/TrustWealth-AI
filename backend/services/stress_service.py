# backend/services/stress_service.py

from data_layer.stock_fetcher import StockFetcher
from data_layer.feature_engineering import FeatureEngineer

from ai_engine.stress_testing import StressTestingEngine


class StressService:

    def __init__(self):

        self.fetcher = StockFetcher()

        self.feature_engineer = FeatureEngineer()

        self.engine = StressTestingEngine()

    def simulate(

        self,

        symbol: str,

        investment_amount: float

    ):

        df = self.fetcher.fetch_stock_data(symbol)

        df = self.feature_engineer.generate_features(df)

        result = self.engine.run_stress_test(

            df,

            investment_amount

        )

        return result
