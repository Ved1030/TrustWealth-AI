"""
Goal Engine
===========

Purpose:
Generate portfolio strategy based on user goals.

Supports:

Mode 1:
Investment → Expected future value

Mode 2:
Target future value → Required return + feasibility

Integrates with:
- RecommendationEngine
- RiskEngine
- PortfolioDoctor

USP:
Goal-based intelligent investing
"""

from typing import Dict, Optional

import pandas as pd
import numpy as np

from utils.logger import LoggerManager

from ai_engine.recommendation_engine import RecommendationEngine
from ai_engine.portfolio_doctor import PortfolioDoctor


class GoalEngine:
    """
    Goal-based portfolio generation engine
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(
            self.__class__.__name__
        )

        self.recommendation_engine = RecommendationEngine()

        self.portfolio_doctor = PortfolioDoctor()

    # --------------------------------------------------
    # Main goal analysis function
    # --------------------------------------------------

    def analyze_goal(
        self,
        symbol: str,
        price_data: pd.DataFrame,
        investment_amount: float,
        time_horizon_years: int,
        target_amount: Optional[float] = None
    ) -> Dict:

        try:

            self.logger.info(
                f"Analyzing goal for {symbol}"
            )

            # Calculate expected return assumption
            assumed_return = 0.12  # 12% default

            expected_value = self._calculate_future_value(
                investment_amount,
                assumed_return,
                time_horizon_years
            )

            # Target mode
            if target_amount is not None:

                required_return = self._calculate_required_return(
                    investment_amount,
                    target_amount,
                    time_horizon_years
                )

                feasibility = self._assess_feasibility(
                    required_return
                )

            else:

                required_return = assumed_return

                feasibility = "FEASIBLE"

                target_amount = expected_value

            # Generate recommendation
            recommendation = (
                self.recommendation_engine
                .generate_recommendation(
                    symbol,
                    price_data
                )
            )

            # Portfolio doctor analysis
            doctor_report = (
                self.portfolio_doctor
                .diagnose(
                    symbol,
                    price_data,
                    investment_amount
                )
            )

            allocation = self._generate_allocation(
                investment_amount,
                required_return
            )

            result = {

                "symbol": symbol,

                "investment_amount":
                    float(investment_amount),

                "target_amount":
                    float(round(target_amount, 2)),

                "time_horizon_years":
                    time_horizon_years,

                "expected_value":
                    float(round(expected_value, 2)),

                "required_return_percent":
                    float(round(required_return * 100, 2)),

                "feasibility":
                    feasibility,

                "recommendation":
                    recommendation["recommendation"],

                "trust_score":
                    doctor_report["trust_score"],

                "health_score":
                    doctor_report["health_score"],

                "suggested_allocation":
                    allocation,

                "goal_summary":
                    self._generate_summary(
                        feasibility,
                        required_return,
                        target_amount
                    )

            }

            self.logger.info(
                f"Goal analysis completed for {symbol}"
            )

            return result

        except Exception as e:

            self.logger.error(
                f"Goal analysis failed: {str(e)}"
            )

            raise

    # --------------------------------------------------
    # Future value calculation
    # --------------------------------------------------

    def _calculate_future_value(
        self,
        investment,
        rate,
        years
    ) -> float:

        return investment * ((1 + rate) ** years)

    # --------------------------------------------------
    # Required return calculation
    # --------------------------------------------------

    def _calculate_required_return(
        self,
        investment,
        target,
        years
    ) -> float:

        return (target / investment) ** (1 / years) - 1

    # --------------------------------------------------
    # Feasibility assessment
    # --------------------------------------------------

    def _assess_feasibility(
        self,
        required_return
    ) -> str:

        percent = required_return * 100

        if percent <= 15:
            return "HIGHLY FEASIBLE"

        elif percent <= 25:
            return "MODERATELY FEASIBLE"

        elif percent <= 35:
            return "RISKY"

        else:
            return "VERY HIGH RISK / UNLIKELY"

    # --------------------------------------------------
    # Allocation generator
    # --------------------------------------------------

    def _generate_allocation(
        self,
        investment_amount,
        required_return
    ) -> Dict:

        if required_return <= 0.15:

            allocation = {

                "large_cap": 0.60,
                "mid_cap": 0.25,
                "etf": 0.15

            }

        elif required_return <= 0.25:

            allocation = {

                "large_cap": 0.40,
                "mid_cap": 0.40,
                "small_cap": 0.20

            }

        else:

            allocation = {

                "mid_cap": 0.40,
                "small_cap": 0.40,
                "high_growth": 0.20

            }

        return {

            key: float(round(value * investment_amount, 2))

            for key, value in allocation.items()

        }

    # --------------------------------------------------
    # Summary generator
    # --------------------------------------------------

    def _generate_summary(
        self,
        feasibility,
        required_return,
        target_amount
    ) -> str:

        percent = round(required_return * 100, 2)

        return (

            f"To reach ₹{target_amount}, "
            f"you need {percent}% annual return. "
            f"Goal feasibility: {feasibility}."

        )
