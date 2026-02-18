"""
Health Score Engine
===================

Purpose:
Evaluates overall health of a portfolio or stock.

Uses:
- RiskEngine
- RegimeDetector
- Volatility
- Drawdown

Outputs:
Health Score (0–100)
Health Level
Problems
Suggestions

USP:
Portfolio Doctor Intelligence
"""

from typing import Dict, List

import numpy as np
import pandas as pd

from utils.logger import LoggerManager

from ai_engine.risk_engine import RiskEngine
from ai_engine.regime_detector import RegimeDetector


class HealthScoreEngine:
    """
    Calculates Portfolio Health Score
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(
            self.__class__.__name__
        )

        self.risk_engine = RiskEngine()

        self.regime_detector = RegimeDetector()

    # --------------------------------------------------
    # Main health score function
    # --------------------------------------------------

    def calculate_health_score(
        self,
        price_data: pd.DataFrame
    ) -> Dict:

        try:

            self.logger.info("Calculating portfolio health score")

            prices = self._get_close_prices(price_data)

            returns = prices.pct_change().dropna()

            volatility = self._calculate_volatility(returns)

            drawdown = self._calculate_drawdown(prices)

            risk_report = self.risk_engine.analyze_risk(price_data)

            risk_score = risk_report.get("risk_score", 50)

            regime_report = self.regime_detector.detect_regime(
                price_data
            )

            regime = regime_report.get("regime", "SIDEWAYS")

            health_score = self._compute_health_score(
                risk_score,
                volatility,
                drawdown,
                regime
            )

            health_level = self._get_health_level(
                health_score
            )

            problems = self._identify_problems(
                risk_score,
                volatility,
                drawdown,
                regime
            )

            suggestions = self._generate_suggestions(
                problems
            )

            result = {

                "health_score": health_score,

                "health_level": health_level,

                "metrics": {

                    "risk_score": float(round(risk_score, 2)),

                    "volatility": float(round(volatility, 4)),

                    "drawdown": float(round(drawdown, 4)),

                    "regime": regime

                },

                "problems": problems,

                "suggestions": suggestions

            }

            self.logger.info(
                f"Health Score calculated: {health_score} ({health_level})"
            )

            return result

        except Exception as e:

            self.logger.error(
                f"Health score calculation failed: {str(e)}"
            )

            raise

    # --------------------------------------------------
    # Close price detection
    # --------------------------------------------------

    def _get_close_prices(
        self,
        df: pd.DataFrame
    ) -> pd.Series:

        possible_columns = [
            "Close",
            "close",
            "Adj Close",
            "adj_close",
            "adjclose"
        ]

        for col in possible_columns:

            if col in df.columns:
                return df[col]

        raise ValueError(
            f"No Close column found in data: {df.columns.tolist()}"
        )

    # --------------------------------------------------
    # Volatility calculation
    # --------------------------------------------------

    def _calculate_volatility(
        self,
        returns: pd.Series
    ) -> float:

        return float(
            returns.std() * np.sqrt(252)
        )

    # --------------------------------------------------
    # Drawdown calculation
    # --------------------------------------------------

    def _calculate_drawdown(
        self,
        prices: pd.Series
    ) -> float:

        peak = prices.expanding(min_periods=1).max()

        drawdown = (prices - peak) / peak

        return float(abs(drawdown.min()))

    # --------------------------------------------------
    # Health score computation
    # --------------------------------------------------

    def _compute_health_score(
        self,
        risk_score: float,
        volatility: float,
        drawdown: float,
        regime: str
    ) -> int:

        score = 100

        # Risk impact
        score -= risk_score * 0.4

        # Volatility impact
        score -= volatility * 100 * 0.3

        # Drawdown impact
        score -= drawdown * 100 * 0.2

        # Regime impact
        if regime.upper() == "BEAR":
            score -= 15

        elif regime.upper() == "VOLATILE":
            score -= 10

        elif regime.upper() == "BULL":
            score += 5

        score = max(0, min(score, 100))

        return int(score)

    # --------------------------------------------------
    # Health level classification
    # --------------------------------------------------

    def _get_health_level(
        self,
        score: int
    ) -> str:

        if score >= 80:
            return "EXCELLENT"

        elif score >= 60:
            return "GOOD"

        elif score >= 40:
            return "MODERATE"

        elif score >= 20:
            return "POOR"

        else:
            return "CRITICAL"

    # --------------------------------------------------
    # Identify problems
    # --------------------------------------------------

    def _identify_problems(
        self,
        risk_score: float,
        volatility: float,
        drawdown: float,
        regime: str
    ) -> List[str]:

        problems = []

        if risk_score > 70:
            problems.append("High risk exposure")

        if volatility > 0.4:
            problems.append("High volatility")

        if drawdown > 0.3:
            problems.append("Large drawdown detected")

        if regime.upper() == "BEAR":
            problems.append("Bear market conditions")

        if not problems:
            problems.append("No major problems detected")

        return problems

    # --------------------------------------------------
    # Generate suggestions
    # --------------------------------------------------

    def _generate_suggestions(
        self,
        problems: List[str]
    ) -> List[str]:

        suggestions = []

        if "High risk exposure" in problems:
            suggestions.append(
                "Reduce allocation to high-risk assets"
            )

        if "High volatility" in problems:
            suggestions.append(
                "Diversify into stable assets"
            )

        if "Large drawdown detected" in problems:
            suggestions.append(
                "Review portfolio and rebalance"
            )

        if "Bear market conditions" in problems:
            suggestions.append(
                "Consider defensive assets"
            )

        if "No major problems detected" in problems:
            suggestions.append(
                "Portfolio is healthy. Maintain current allocation"
            )

        return suggestions
