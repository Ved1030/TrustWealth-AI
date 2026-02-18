"""
Portfolio Doctor Engine
=======================

Purpose:
Acts as an AI financial advisor.

Combines:
- HealthScoreEngine
- CrashPredictor
- StressTestingEngine
- ExplainabilityEngine

Outputs:
Diagnosis
Problems
Recommendations
Risk assessment

USP:
AI Portfolio Doctor
"""

from typing import Dict, List

import pandas as pd

from utils.logger import LoggerManager

from ai_engine.health_score import HealthScoreEngine
from ai_engine.crash_predictor import CrashPredictor
from ai_engine.stress_testing import StressTestingEngine
from ai_engine.explainability import ExplainabilityEngine


class PortfolioDoctor:
    """
    AI Portfolio Doctor Engine
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(
            self.__class__.__name__
        )

        self.health_engine = HealthScoreEngine()

        self.crash_predictor = CrashPredictor()

        self.stress_engine = StressTestingEngine()

        self.explain_engine = ExplainabilityEngine()

    # --------------------------------------------------
    # Main diagnosis function
    # --------------------------------------------------

    def diagnose(
        self,
        symbol: str,
        price_data: pd.DataFrame,
        investment_amount: float = 100000
    ) -> Dict:

        try:

            self.logger.info(
                f"Running portfolio diagnosis for {symbol}"
            )

            # Health analysis

            health_report = (
                self.health_engine.calculate_health_score(
                    price_data
                )
            )

            # Crash analysis

            crash_report = (
                self.crash_predictor.predict(
                    price_data
                )
            )

            # Stress test

            stress_report = (
                self.stress_engine.run_stress_test(
                    price_data,
                    investment_amount
                )
            )

            # Explainability

            explain_report = (
                self.explain_engine.generate_explanation(
                    symbol,
                    price_data
                )
            )

            # Diagnosis summary

            diagnosis = self._generate_diagnosis(
                health_report,
                crash_report
            )

            problems = self._aggregate_problems(
                health_report,
                crash_report
            )

            recommendations = self._generate_recommendations(
                health_report,
                crash_report,
                stress_report
            )

            result = {

                "symbol": symbol,

                "diagnosis": diagnosis,

                "health_score":
                    health_report["health_score"],

                "health_level":
                    health_report["health_level"],

                "crash_risk":
                    crash_report["risk_level"],

                "crash_probability":
                    crash_report["crash_probability"],

                "worst_case_loss":
                    stress_report["worst_case"][
                        "loss_amount"
                    ],

                "recommendation":
                    explain_report["recommendation"],

                "trust_score":
                    explain_report["trust_score"],

                "problems": problems,

                "recommendations": recommendations,

                "summary":
                    self._generate_summary(
                        diagnosis,
                        recommendations
                    )

            }

            self.logger.info(
                f"Portfolio diagnosis completed for {symbol}"
            )

            return result

        except Exception as e:

            self.logger.error(
                f"Portfolio diagnosis failed: {str(e)}"
            )

            raise

    # --------------------------------------------------
    # Diagnosis generator
    # --------------------------------------------------

    def _generate_diagnosis(
        self,
        health_report,
        crash_report
    ) -> str:

        health_score = health_report["health_score"]

        crash_risk = crash_report["risk_level"]

        if health_score >= 80 and crash_risk == "LOW":
            return "EXCELLENT"

        elif health_score >= 60 and crash_risk in ["LOW", "MEDIUM"]:
            return "GOOD"

        elif health_score >= 40:
            return "MODERATE"

        else:
            return "POOR"

    # --------------------------------------------------
    # Aggregate problems
    # --------------------------------------------------

    def _aggregate_problems(
        self,
        health_report,
        crash_report
    ) -> List[str]:

        problems = []

        problems.extend(
            health_report.get("problems", [])
        )

        if crash_report["risk_level"] == "HIGH":

            problems.append(
                "High crash risk detected"
            )

        return list(set(problems))

    # --------------------------------------------------
    # Generate recommendations
    # --------------------------------------------------

    def _generate_recommendations(
        self,
        health_report,
        crash_report,
        stress_report
    ) -> List[str]:

        recommendations = []

        recommendations.extend(
            health_report.get("suggestions", [])
        )

        if crash_report["risk_level"] == "HIGH":

            recommendations.append(
                "Reduce exposure to high-risk assets"
            )

        worst_loss = stress_report[
            "worst_case"
        ]["loss_amount"]

        if worst_loss > 30000:

            recommendations.append(
                "Consider diversification to reduce stress loss"
            )

        return list(set(recommendations))

    # --------------------------------------------------
    # Summary generator
    # --------------------------------------------------

    def _generate_summary(
        self,
        diagnosis: str,
        recommendations: List[str]
    ) -> str:

        summary = (

            f"Portfolio condition is {diagnosis}. "

            f"Recommended actions: "

            f"{', '.join(recommendations)}."

        )

        return summary
