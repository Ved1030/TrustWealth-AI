from typing import Dict

from ai_engine.trust_score import TrustScoreEngine

from ai_engine.risk_engine import RiskEngine
from ai_engine.sentiment_engine import SentimentEngine
from ai_engine.regime_detector import RegimeDetector

from data_layer.stock_fetcher import StockFetcher
from data_layer.feature_engineering import FeatureEngineer


class TrustService:
    """
    Trust Service connects backend route to TrustScoreEngine.

    It gathers:
    - risk_report
    - sentiment_report
    - regime_report

    and sends them to TrustScoreEngine.
    """

    def __init__(self):

        self.engine = TrustScoreEngine()

        self.risk_engine = RiskEngine()

        self.sentiment_engine = SentimentEngine()

        self.regime_detector = RegimeDetector()

        self.fetcher = StockFetcher()

        self.feature_engineer = FeatureEngineer()

    # --------------------------------------------------
    # Main function used by API route
    # --------------------------------------------------

    def calculate(self, symbol: str) -> Dict:

        try:

            # Step 1 — Fetch stock data
            df = self.fetcher.fetch_stock_data(symbol)

            # Step 2 — Generate features
            df = self.feature_engineer.generate_features(df)

            # Step 3 — Generate reports required by TrustScoreEngine

            risk_report = self.risk_engine.analyze_risk(df)

            sentiment_report = self.sentiment_engine.analyze_sentiment(symbol)

            regime_report = self.regime_detector.detect_regime(df)

            # Step 4 — Calculate trust score

            result = self.engine.calculate_trust_score(
                risk_report,
                sentiment_report,
                regime_report
            )

            return result

        except Exception as e:

            raise Exception(f"TrustService failed: {str(e)}")
