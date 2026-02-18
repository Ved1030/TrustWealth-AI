from ai_engine.portfolio_doctor import PortfolioDoctor

from data_layer.stock_fetcher import StockFetcher
from data_layer.feature_engineering import FeatureEngineer


class DoctorService:

    def __init__(self):

        self.doctor = PortfolioDoctor()

        self.fetcher = StockFetcher()

        self.feature_engineer = FeatureEngineer()

    def diagnose(self, symbol: str):

        try:

            # Step 1 — fetch stock data
            df = self.fetcher.fetch_stock_data(symbol)

            if df is None or df.empty:
                raise Exception("No stock data fetched")

            # Step 2 — generate features
            df = self.feature_engineer.generate_features(df)

            if df is None or df.empty:
                raise Exception("Feature engineering failed")

            # Step 3 — run doctor diagnosis
            result = self.doctor.diagnose(
                symbol=symbol,
                price_data=df,
                investment_amount=100000
            )

            return result

        except Exception as e:

            raise Exception(f"DoctorService failed: {str(e)}")
