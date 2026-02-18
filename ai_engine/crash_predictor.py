"""
Crash Predictor Engine
======================

Purpose:
Detect crash probability using:

• Volatility
• Maximum Drawdown
• Risk Score
• Market Regime
• ML Crash Model

Output:
Crash Probability %
Crash Risk Level
Recommendation

USP:
Crash protection system
"""

import numpy as np
import pandas as pd

from utils.logger import LoggerManager

from backend.repositories.model_repository import ModelRepository

from ai_engine.risk_engine import RiskEngine
from ai_engine.regime_detector import RegimeDetector


class CrashPredictor:
    """
    Crash Predictor Engine
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(
            self.__class__.__name__
        )

        self.risk_engine = RiskEngine()

        self.regime_detector = RegimeDetector()

        # Load ML models

        self.model_repo = ModelRepository()

        self.crash_model = (
            self.model_repo.get_model("crash_model")
        )

        self.scaler = (
            self.model_repo.get_model("scaler")
        )

    # ---------------------------------------------------
    # Calculate Volatility
    # ---------------------------------------------------

    def calculate_volatility(
        self,
        returns: pd.Series
    ) -> float:

        return returns.std() * np.sqrt(252)

    # ---------------------------------------------------
    # Calculate Maximum Drawdown
    # ---------------------------------------------------

    def calculate_drawdown(
        self,
        prices: pd.Series
    ) -> float:

        peak = prices.expanding(
            min_periods=1
        ).max()

        drawdown = (prices - peak) / peak

        max_drawdown = drawdown.min()

        return abs(max_drawdown)

    # ---------------------------------------------------
    # ML Crash Probability Prediction
    # ---------------------------------------------------

    def _ml_predict(
        self,
        volatility: float,
        drawdown: float,
        risk_score: float,
        regime: str,
        regime_confidence: float
    ) -> float | None:

        try:

            if (
                self.crash_model is None
                or self.scaler is None
            ):

                self.logger.warning(
                    "Crash ML model not available, using rule fallback"
                )

                return None

            regime_map = {

                "BULL": 0,
                "SIDEWAYS": 1,
                "BEAR": 2,
                "CRASH": 3

            }

            regime_value = regime_map.get(
                regime.upper(),
                1
            )

            features = np.array([[
                volatility,
                drawdown,
                risk_score,
                regime_value,
                regime_confidence
            ]])

            features_scaled = (
                self.scaler.transform(features)
            )

            prediction = (
                self.crash_model
                .predict(features_scaled)[0]
            )

            # Convert classification → probability %

            if prediction == 1:
                probability = 75.0
            else:
                probability = 25.0

            self.logger.info(
                f"ML crash probability: {probability}%"
            )

            return probability

        except Exception as e:

            self.logger.error(
                f"Crash ML prediction failed: {str(e)}"
            )

            return None

    # ---------------------------------------------------
    # Rule-based fallback probability
    # ---------------------------------------------------

    def calculate_crash_probability(
        self,
        volatility: float,
        drawdown: float,
        risk_score: float,
        regime: str
    ) -> float:

        probability = 0

        probability += volatility * 40

        probability += drawdown * 40

        probability += risk_score * 0.2

        if regime == "bear":

            probability += 20

        elif regime == "volatile":

            probability += 15

        elif regime == "bull":

            probability -= 10

        probability = max(
            0,
            min(probability, 100)
        )

        return round(probability, 2)

    # ---------------------------------------------------
    # Risk classification
    # ---------------------------------------------------

    def classify_risk(
        self,
        probability: float
    ) -> str:

        if probability >= 70:

            return "HIGH"

        elif probability >= 40:

            return "MEDIUM"

        else:

            return "LOW"

    # ---------------------------------------------------
    # Recommendation
    # ---------------------------------------------------

    def generate_recommendation(
        self,
        risk_level: str
    ) -> str:

        if risk_level == "HIGH":

            return "Reduce exposure immediately"

        elif risk_level == "MEDIUM":

            return "Monitor closely / Partial hedge"

        else:

            return "Safe to hold"

    # ---------------------------------------------------
    # Main prediction function
    # ---------------------------------------------------

    def predict(
        self,
        price_data: pd.DataFrame
    ) -> dict:

        try:

            self.logger.info(
                "Running crash prediction"
            )

            # Detect close column

            close_column = None

            possible_columns = [

                "Close",
                "close",
                "Adj Close",
                "adj_close",
                "adjclose"

            ]

            for col in possible_columns:

                if col in price_data.columns:

                    close_column = col
                    break

            if close_column is None:

                raise ValueError(
                    "Close column not found"
                )

            prices = price_data[close_column]

            returns = prices.pct_change().dropna()

            volatility = self.calculate_volatility(
                returns
            )

            drawdown = self.calculate_drawdown(
                prices
            )

            # Risk engine

            risk_result = (
                self.risk_engine
                .analyze_risk(price_data)
            )

            risk_score = risk_result.get(
                "risk_score",
                50
            )

            # Regime engine

            regime_result = (
                self.regime_detector
                .detect_regime(price_data)
            )

            regime = regime_result.get(
                "regime",
                "SIDEWAYS"
            )

            regime_confidence = regime_result.get(
                "confidence",
                0.5
            )

            # Try ML prediction first

            crash_probability = self._ml_predict(
                volatility,
                drawdown,
                risk_score,
                regime,
                regime_confidence
            )

            # fallback to rule logic

            if crash_probability is None:

                crash_probability = (
                    self.calculate_crash_probability(
                        volatility,
                        drawdown,
                        risk_score,
                        regime.lower()
                    )
                )

            risk_level = self.classify_risk(
                crash_probability
            )

            recommendation = (
                self.generate_recommendation(
                    risk_level
                )
            )

            result = {

                "crash_probability": float(
                    round(crash_probability, 2)
                ),

                "risk_level": risk_level,

                "recommendation": recommendation,

                "metrics": {

                    "volatility": float(
                        round(volatility, 4)
                    ),

                    "max_drawdown": float(
                        round(drawdown, 4)
                    ),

                    "risk_score": float(
                        round(risk_score, 2)
                    ),

                    "regime": regime

                }

            }

            self.logger.info(
                "Crash prediction completed"
            )

            return result

        except Exception as e:

            self.logger.error(
                f"Crash prediction failed: {str(e)}"
            )

            raise
