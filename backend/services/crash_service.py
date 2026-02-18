from data_layer.stock_fetcher import StockFetcher
from data_layer.feature_engineering import FeatureEngineer

from ai_engine.crash_predictor import CrashPredictor


class CrashService:

    def __init__(self):

        self.fetcher = StockFetcher()

        self.engineer = FeatureEngineer()

        self.engine = CrashPredictor()

    def predict(self, symbol: str):

        df = self.fetcher.fetch_stock_data(symbol)

        df = self.engineer.generate_features(df)

        result = self.engine.predict(df)

        return result
