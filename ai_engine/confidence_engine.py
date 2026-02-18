from typing import Dict

from utils.logger import LoggerManager


class ConfidenceEngine:
    """
    Calculates overall confidence in AI recommendation.

    Combines:
    - Risk confidence
    - Sentiment confidence
    - Regime confidence

    Output:
    Confidence score (0 to 1)
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(self.__class__.__name__)

    # --------------------------------------------------
    # Main confidence calculation
    # --------------------------------------------------

    def calculate_confidence(
        self,
        risk_report: Dict,
        sentiment_report: Dict,
        regime_report: Dict
    ) -> Dict:

        try:

            self.logger.info("Calculating overall confidence")

            risk_conf = self._risk_confidence(
                risk_report["risk_score"]
            )

            sentiment_conf = sentiment_report.get(
                "confidence", 0
            )

            regime_conf = regime_report.get(
                "confidence", 0
            )

            overall_confidence = (
                risk_conf * 0.4 +
                sentiment_conf * 0.3 +
                regime_conf * 0.3
            )

            overall_confidence = min(
                max(overall_confidence, 0),
                1
            )

            result = {

                "overall_confidence": float(overall_confidence),

                "risk_confidence": float(risk_conf),

                "sentiment_confidence": float(sentiment_conf),

                "regime_confidence": float(regime_conf)

            }

            self.logger.info(
                f"Confidence calculated: {overall_confidence:.2f}"
            )

            return result

        except Exception as e:

            self.logger.error(
                f"Confidence calculation failed: {str(e)}"
            )

            raise

    # --------------------------------------------------
    # Risk confidence calculation
    # --------------------------------------------------

    def _risk_confidence(
        self,
        risk_score: float
    ) -> float:
        """
        Convert risk score (0–100) to confidence (0–1)
        Lower risk = higher confidence
        """

        confidence = 1 - (risk_score / 100)

        confidence = min(max(confidence, 0), 1)

        return confidence
