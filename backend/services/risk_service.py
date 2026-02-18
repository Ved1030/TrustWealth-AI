from typing import Dict

from ai_engine.risk_engine import RiskEngine

from data_layer.stock_fetcher import StockFetcher
from data_layer.feature_engineering import FeatureEngineer


class RiskService:

    def __init__(self):

        self.fetcher = StockFetcher()

        self.feature_engineer = FeatureEngineer()

        self.engine = RiskEngine()

    def calculate(self, symbol: str) -> Dict:

        try:

            # Step 1 — Fetch raw stock data
            df = self.fetcher.fetch_stock_data(symbol)

            if df is None or df.empty:
                raise Exception("StockFetcher returned empty dataframe")

            # Step 2 — Feature engineering
            df = self.feature_engineer.generate_features(df)

            if df is None or df.empty:
                raise Exception("FeatureEngineer returned empty dataframe")

            # Step 3 — Ensure required column exists
            if "close" not in df.columns:
                raise Exception(f"'close' column missing. Columns: {df.columns.tolist()}")

            # Step 4 — Risk calculation
            risk_report = self.engine.analyze_risk(df)

            # Step 5 — Validate result
            if not isinstance(risk_report, dict):
                raise Exception("RiskEngine returned invalid format")

            return risk_report

        except Exception as e:

            # Show REAL error instead of hiding it
            raise Exception(f"RiskService failed: {str(e)}")
