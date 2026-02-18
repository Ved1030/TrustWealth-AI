from typing import Dict, List, Tuple

import numpy as np
import pandas as pd

from utils.logger import LoggerManager

from backend.repositories.model_repository import ModelRepository

from ai_engine.risk_engine import RiskEngine
from ai_engine.sentiment_engine import SentimentEngine
from ai_engine.regime_detector import RegimeDetector


class RecommendationEngine:
    """
    Core decision engine of TrustWealth AI.
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(
            self.__class__.__name__
        )

        # Core engines
        self.risk_engine = RiskEngine()
        self.sentiment_engine = SentimentEngine()
        self.regime_detector = RegimeDetector()

        # Load ML models
        self.model_repo = ModelRepository()

        self.recommendation_model = (
            self.model_repo.get_model("recommendation_model")
        )

        self.scaler = (
            self.model_repo.get_model("scaler")
        )

    # ==================================================
    # MAIN PIPELINE
    # ==================================================

    def generate_recommendation(
        self,
        symbol: str,
        df: pd.DataFrame
    ) -> Dict:

        try:

            self.logger.info(
                f"Generating recommendation for {symbol}"
            )

            # Risk analysis
            risk_report = self.risk_engine.analyze_risk(df)
            risk_score = risk_report["risk_score"]

            # Sentiment analysis
            sentiment_report = (
                self.sentiment_engine.analyze_sentiment(symbol)
            )

            sentiment_score = (
                sentiment_report["sentiment_score"]
            )

            # Regime detection
            regime_report = (
                self.regime_detector.detect_regime(df)
            )

            regime = regime_report["regime"]

            regime_confidence = (
                regime_report.get("confidence", 0.5)
            )

            # ML prediction
            ml_recommendation = self._ml_predict(
                risk_score,
                sentiment_score,
                regime,
                regime_confidence
            )

            # Fallback logic
            if ml_recommendation is None:

                recommendation, confidence, reasons = (
                    self._make_decision(
                        risk_score,
                        sentiment_score,
                        regime
                    )
                )

            else:

                recommendation = ml_recommendation

                confidence = regime_confidence

                reasons = [
                    "ML model prediction",
                    f"Risk score: {risk_score:.2f}",
                    f"Sentiment score: {sentiment_score:.2f}",
                    f"Market regime: {regime}"
                ]

            result = {

                "symbol": symbol,

                "recommendation": recommendation,

                "confidence": float(round(confidence, 2)),

                "risk_score": float(round(risk_score, 2)),

                "sentiment_score": float(
                    round(sentiment_score, 3)
                ),

                "market_regime": regime,

                "reasons": reasons
            }

            self.logger.info(
                f"Recommendation: {recommendation}"
            )

            return result

        except Exception as e:

            self.logger.error(
                f"Recommendation failed: {str(e)}"
            )

            raise

    # ==================================================
    # ADD THIS METHOD (THIS FIXES YOUR ERROR)
    # ==================================================

    def predict(
        self,
        symbol: str,
        df: pd.DataFrame
    ) -> Dict:
        """
        Standard interface used by Service Layer
        """

        return self.generate_recommendation(
            symbol,
            df
        )

    # ==================================================
    # ML prediction logic
    # ==================================================

    def _ml_predict(
        self,
        risk_score: float,
        sentiment_score: float,
        regime: str,
        regime_confidence: float
    ) -> str | None:

        try:

            if (
                self.recommendation_model is None
                or self.scaler is None
            ):

                return None

            regime_map = {
                "BULL": 2,
                "SIDEWAYS": 1,
                "BEAR": 0,
                "CRASH": -1
            }

            regime_value = regime_map.get(regime, 1)

            features = np.array([[
                risk_score,
                sentiment_score,
                regime_value,
                regime_confidence
            ]])

            features_scaled = (
                self.scaler.transform(features)
            )

            prediction = (
                self.recommendation_model
                .predict(features_scaled)[0]
            )

            mapping = {
                0: "SELL",
                1: "HOLD",
                2: "BUY"
            }

            return mapping.get(
                prediction,
                "HOLD"
            )

        except Exception:

            return None

    # ==================================================
    # RULE BASED FALLBACK
    # ==================================================

    def _make_decision(
        self,
        risk_score: float,
        sentiment_score: float,
        regime: str
    ) -> Tuple[str, float, List[str]]:

        reasons = []
        score = 0

        if risk_score < 30:
            score += 2
            reasons.append("Low risk")

        elif risk_score < 60:
            reasons.append("Moderate risk")

        else:
            score -= 2
            reasons.append("High risk")

        if sentiment_score > 0.2:
            score += 2
            reasons.append("Positive sentiment")

        elif sentiment_score < -0.2:
            score -= 2
            reasons.append("Negative sentiment")

        else:
            reasons.append("Neutral sentiment")

        if regime == "BULL":
            score += 2
            reasons.append("Bull market")

        elif regime == "BEAR":
            score -= 2
            reasons.append("Bear market")

        elif regime == "CRASH":
            score -= 4
            reasons.append("Crash risk")

        else:
            reasons.append("Sideways market")

        if score >= 3:
            recommendation = "BUY"

        elif score <= -3:
            recommendation = "SELL"

        else:
            recommendation = "HOLD"

        confidence = min(abs(score) / 6, 1.0)

        return recommendation, confidence, reasons
