"""
Explainability Engine
=====================

Purpose:
Explain WHY AI made a recommendation.

Uses:
- RiskEngine
- SentimentEngine
- RegimeDetector
- TrustScoreEngine
- RecommendationEngine

Outputs:
Clear explanation
Factor analysis
Decision reasoning

USP:
Explainable AI transparency
"""

from typing import Dict, List

from utils.logger import LoggerManager

from ai_engine.risk_engine import RiskEngine
from ai_engine.sentiment_engine import SentimentEngine
from ai_engine.regime_detector import RegimeDetector
from ai_engine.trust_score import TrustScoreEngine
from ai_engine.recommendation_engine import RecommendationEngine


class ExplainabilityEngine:
    """
    Explainability Engine for AI recommendations
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(
            self.__class__.__name__
        )

        self.risk_engine = RiskEngine()

        self.sentiment_engine = SentimentEngine()

        self.regime_detector = RegimeDetector()

        self.trust_engine = TrustScoreEngine()

        self.recommendation_engine = RecommendationEngine()

    # --------------------------------------------------
    # Main explainability function
    # --------------------------------------------------

    def generate_explanation(
        self,
        symbol: str,
        price_data
    ) -> Dict:

        try:

            self.logger.info(
                f"Generating explanation for {symbol}"
            )

            # Run core engines

            risk_report = self.risk_engine.analyze_risk(
                price_data
            )

            sentiment_report = (
                self.sentiment_engine.analyze_sentiment(
                    symbol
                )
            )

            regime_report = (
                self.regime_detector.detect_regime(
                    price_data
                )
            )

            recommendation_report = (
              self.recommendation_engine.generate_recommendation(
              symbol,
              price_data
              )
            )

            trust_report = (
                self.trust_engine.calculate_trust_score(
                    risk_report,
                    sentiment_report,
                    regime_report
                )
            )

            # Build explanation

            explanation_points = (
                self._build_explanation_points(
                    risk_report,
                    sentiment_report,
                    regime_report,
                    trust_report
                )
            )

            summary = self._build_summary(
                recommendation_report,
                trust_report
            )

            result = {

                "symbol": symbol,

                "recommendation":
                    recommendation_report["recommendation"],

                "trust_score":
                    trust_report["trust_score"],

                "trust_level":
                    trust_report["trust_level"],

                "explanation_points":
                    explanation_points,

                "summary":
                    summary,

                "factor_analysis": {

                    "risk_score":
                        float(
                            round(
                                risk_report["risk_score"], 2
                            )
                        ),

                    "sentiment_score":
                        float(
                            round(
                                sentiment_report[
                                    "sentiment_score"
                                ], 2
                            )
                        ),

                    "regime":
                        regime_report["regime"],

                    "confidence":
                        float(
                            round(
                                trust_report[
                                    "confidence"
                                ], 2
                            )
                        )

                }

            }

            self.logger.info(
                f"Explanation generated for {symbol}"
            )

            return result

        except Exception as e:

            self.logger.error(
                f"Explainability failed: {str(e)}"
            )

            raise

    # --------------------------------------------------
    # Build explanation points
    # --------------------------------------------------

    def _build_explanation_points(
        self,
        risk_report,
        sentiment_report,
        regime_report,
        trust_report
    ) -> List[str]:

        points = []

        risk_score = risk_report["risk_score"]

        sentiment_score = sentiment_report[
            "sentiment_score"
        ]

        regime = regime_report["regime"]

        trust_score = trust_report["trust_score"]

        # Risk explanation

        if risk_score < 30:
            points.append(
                "Low risk detected, making it safer investment"
            )

        elif risk_score < 70:
            points.append(
                "Moderate risk detected"
            )

        else:
            points.append(
                "High risk detected, caution advised"
            )

        # Sentiment explanation

        if sentiment_score > 0.3:
            points.append(
                "Positive market sentiment"
            )

        elif sentiment_score < -0.3:
            points.append(
                "Negative market sentiment"
            )

        else:
            points.append(
                "Neutral market sentiment"
            )

        # Regime explanation

        if regime.upper() == "BULL":
            points.append(
                "Bullish market regime supports growth"
            )

        elif regime.upper() == "BEAR":
            points.append(
                "Bearish market regime indicates caution"
            )

        else:
            points.append(
                "Stable market regime detected"
            )

        # Trust explanation

        if trust_score > 80:
            points.append(
                "Very high confidence in recommendation"
            )

        elif trust_score > 60:
            points.append(
                "High confidence in recommendation"
            )

        else:
            points.append(
                "Moderate confidence in recommendation"
            )

        return points

    # --------------------------------------------------
    # Summary generator
    # --------------------------------------------------

    def _build_summary(
        self,
        recommendation_report,
        trust_report
    ) -> str:

        recommendation = (
            recommendation_report[
                "recommendation"
            ]
        )

        trust_level = trust_report["trust_level"]

        summary = (

            f"AI recommends {recommendation}. "

            f"This recommendation has "

            f"{trust_level} trust level "

            f"based on risk, sentiment, "

            f"and market regime analysis."

        )

        return summary
