import numpy as np
import pandas as pd
from typing import Dict

from utils.logger import LoggerManager
from backend.config import config


class RiskEngine:
    """
    Calculates financial risk metrics:
    VaR, CVaR, Volatility, Drawdown, Risk Score
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(self.__class__.__name__)

        self.confidence_level = config.get_setting(
            "risk.confidence_level", 0.95
        )

    # --------------------------------------------------
    # Main risk analysis function
    # --------------------------------------------------

    def analyze_risk(
        self,
        df: pd.DataFrame
    ) -> Dict:
        """
        Full risk analysis pipeline.
        """

        try:

            if df is None or df.empty:
                raise ValueError("DataFrame is empty")

            self.logger.info("Starting risk analysis")

            returns = df["returns"].dropna()

            volatility = self.calculate_volatility(returns)

            var = self.calculate_var(returns)

            cvar = self.calculate_cvar(returns)

            max_drawdown = self.calculate_max_drawdown(df)

            risk_score = self.calculate_risk_score(
                volatility,
                var,
                cvar,
                max_drawdown
            )

            report = {

                "volatility": volatility,
                "var": var,
                "cvar": cvar,
                "max_drawdown": max_drawdown,
                "risk_score": risk_score

            }

            self.logger.info(
                f"Risk analysis complete. Risk score: {risk_score:.2f}"
            )

            return report

        except Exception as e:

            self.logger.error(
                f"Risk analysis failed: {str(e)}"
            )

            raise

    # --------------------------------------------------
    # Individual risk metrics
    # --------------------------------------------------

    def calculate_volatility(
        self,
        returns: pd.Series
    ) -> float:

        volatility = returns.std()

        return float(volatility)

    def calculate_var(
        self,
        returns: pd.Series
    ) -> float:

        percentile = (1 - self.confidence_level) * 100

        var = np.percentile(returns, percentile)

        return float(var)

    def calculate_cvar(
        self,
        returns: pd.Series
    ) -> float:

        var = self.calculate_var(returns)

        cvar = returns[returns <= var].mean()

        return float(cvar)

    def calculate_max_drawdown(
        self,
        df: pd.DataFrame
    ) -> float:

        cumulative = (1 + df["returns"]).cumprod()

        peak = cumulative.cummax()

        drawdown = (cumulative - peak) / peak

        max_drawdown = drawdown.min()

        return float(max_drawdown)

    # --------------------------------------------------
    # Risk scoring
    # --------------------------------------------------

    def calculate_risk_score(
        self,
        volatility: float,
        var: float,
        cvar: float,
        drawdown: float
    ) -> float:
        """
        Risk score from 0 (safe) to 100 (dangerous)
        """

        score = (
            abs(volatility) * 100 +
            abs(var) * 200 +
            abs(cvar) * 200 +
            abs(drawdown) * 100
        )

        return min(score, 100)
