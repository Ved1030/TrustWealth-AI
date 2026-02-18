from typing import Dict

from utils.logger import LoggerManager

from ai_engine.confidence_engine import ConfidenceEngine


class TrustScoreEngine:
    """
    Calculates Trust Score (0–100) for AI recommendation.

    Uses:
    - ConfidenceEngine
    - Data reliability factors

    Outputs:
    Trust Score
    Trust Level
    Explanation
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(self.__class__.__name__)

        self.confidence_engine = ConfidenceEngine()

    # --------------------------------------------------
    # Main trust score calculation
    # --------------------------------------------------

    def calculate_trust_score(
        self,
        risk_report: Dict,
        sentiment_report: Dict,
        regime_report: Dict
    ) -> Dict:

        try:

            self.logger.info("Calculating Trust Score")

            confidence_report = self.confidence_engine.calculate_confidence(
                risk_report,
                sentiment_report,
                regime_report
            )

            overall_confidence = confidence_report["overall_confidence"]

            trust_score = int(overall_confidence * 100)

            trust_level = self._get_trust_level(trust_score)

            explanation = self._generate_explanation(
                trust_score,
                confidence_report
            )

            result = {

                "trust_score": trust_score,

                "trust_level": trust_level,

                "confidence": overall_confidence,

                "components": confidence_report,

                "explanation": explanation

            }

            self.logger.info(
                f"Trust Score calculated: {trust_score} ({trust_level})"
            )

            return result

        except Exception as e:

            self.logger.error(
                f"Trust score calculation failed: {str(e)}"
            )

            raise

    # --------------------------------------------------
    # Trust level classification
    # --------------------------------------------------

    def _get_trust_level(
        self,
        score: int
    ) -> str:

        if score >= 80:
            return "VERY HIGH"

        elif score >= 60:
            return "HIGH"

        elif score >= 40:
            return "MODERATE"

        elif score >= 20:
            return "LOW"

        else:
            return "VERY LOW"

    # --------------------------------------------------
    # Explanation generator
    # --------------------------------------------------

    def _generate_explanation(
        self,
        trust_score: int,
        confidence_report: Dict
    ) -> str:

        risk_conf = confidence_report["risk_confidence"]
        sentiment_conf = confidence_report["sentiment_confidence"]
        regime_conf = confidence_report["regime_confidence"]

        strongest = max(
            risk_conf,
            sentiment_conf,
            regime_conf
        )

        weakest = min(
            risk_conf,
            sentiment_conf,
            regime_conf
        )

        if strongest == risk_conf:
            strong_factor = "risk analysis"

        elif strongest == sentiment_conf:
            strong_factor = "sentiment analysis"

        else:
            strong_factor = "market regime detection"

        if weakest == risk_conf:
            weak_factor = "risk analysis"

        elif weakest == sentiment_conf:
            weak_factor = "sentiment analysis"

        else:
            weak_factor = "market regime detection"

        explanation = (
            f"Trust score is {trust_score}/100. "
            f"Strongest confidence comes from {strong_factor}, "
            f"while weakest confidence comes from {weak_factor}."
        )

        return explanation
