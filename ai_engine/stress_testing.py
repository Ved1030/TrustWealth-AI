"""
Stress Testing Engine
=====================

Purpose:
Simulate market crash scenarios and estimate portfolio loss.

Uses:
- RiskEngine
- Volatility
- Portfolio value

Outputs:
Loss estimate
Loss %
Stress level
Recommendations

USP:
Crash Simulation Intelligence
"""

from typing import Dict, List

import numpy as np
import pandas as pd

from utils.logger import LoggerManager

from ai_engine.risk_engine import RiskEngine


class StressTestingEngine:
    """
    Stress Testing Engine for crash simulations
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(
            self.__class__.__name__
        )

        self.risk_engine = RiskEngine()

        # Standard crash scenarios
        self.crash_scenarios = [-0.10, -0.20, -0.30, -0.40]

    # --------------------------------------------------
    # Main function
    # --------------------------------------------------

    def run_stress_test(
        self,
        price_data: pd.DataFrame,
        investment_amount: float = 100000
    ) -> Dict:

        try:

            self.logger.info("Running stress test")

            prices = self._get_close_prices(price_data)

            current_price = float(prices.iloc[-1])

            risk_report = self.risk_engine.analyze_risk(price_data)

            risk_score = risk_report.get("risk_score", 50)

            scenarios = []

            for crash in self.crash_scenarios:

                loss_amount = investment_amount * abs(crash)

                portfolio_value = investment_amount - loss_amount

                stress_level = self._classify_stress_level(
                    abs(crash)
                )

                scenarios.append({

                    "crash_percent": int(crash * 100),

                    "loss_amount": float(round(loss_amount, 2)),

                    "portfolio_value": float(round(portfolio_value, 2)),

                    "stress_level": stress_level

                })

            worst_case = scenarios[-1]

            recommendation = self._generate_recommendation(
                risk_score,
                worst_case["stress_level"]
            )

            result = {

                "investment_amount": float(investment_amount),

                "current_price": float(round(current_price, 2)),

                "risk_score": float(round(risk_score, 2)),

                "scenarios": scenarios,

                "worst_case": worst_case,

                "recommendation": recommendation

            }

            self.logger.info("Stress test completed")

            return result

        except Exception as e:

            self.logger.error(
                f"Stress test failed: {str(e)}"
            )

            raise

    # --------------------------------------------------
    # Detect close column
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
            f"No Close column found: {df.columns.tolist()}"
        )

    # --------------------------------------------------
    # Classify stress level
    # --------------------------------------------------

    def _classify_stress_level(
        self,
        crash_percent: float
    ) -> str:

        if crash_percent >= 0.40:
            return "EXTREME"

        elif crash_percent >= 0.30:
            return "VERY HIGH"

        elif crash_percent >= 0.20:
            return "HIGH"

        elif crash_percent >= 0.10:
            return "MODERATE"

        else:
            return "LOW"

    # --------------------------------------------------
    # Generate recommendation
    # --------------------------------------------------

    def _generate_recommendation(
        self,
        risk_score: float,
        worst_stress_level: str
    ) -> str:

        if risk_score > 70 or worst_stress_level in ["EXTREME", "VERY HIGH"]:

            return "Reduce risk exposure and diversify portfolio"

        elif risk_score > 40:

            return "Monitor portfolio and hedge risk"

        else:

            return "Portfolio is resilient under stress conditions"
