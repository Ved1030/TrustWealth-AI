import pandas as pd
import numpy as np
from typing import Dict

from utils.logger import LoggerManager
from backend.config import config


class RegimeDetector:
    """
    Detects market regimes:
    BULL, BEAR, CRASH, SIDEWAYS

    Uses:
    - Trend (moving averages)
    - Volatility
    - Returns
    - Drawdown
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(self.__class__.__name__)

        # thresholds from config or defaults
        self.crash_drawdown_threshold = config.get_setting(
            "regime.crash_drawdown_threshold", -0.20
        )

        self.bull_return_threshold = config.get_setting(
            "regime.bull_return_threshold", 0.02
        )

        self.bear_return_threshold = config.get_setting(
            "regime.bear_return_threshold", -0.02
        )

        self.volatility_threshold = config.get_setting(
            "regime.volatility_threshold", 0.03
        )

    # --------------------------------------------------
    # Main regime detection function
    # --------------------------------------------------

    def detect_regime(
        self,
        df: pd.DataFrame
    ) -> Dict:
        """
        Detect market regime from stock data.
        """

        try:

            if df is None or df.empty:
                raise ValueError("DataFrame is empty")

            self.logger.info("Starting regime detection")

            returns = df["returns"].dropna()

            volatility = returns.std()

            cumulative = (1 + returns).cumprod()

            peak = cumulative.cummax()

            drawdown = (cumulative - peak) / peak

            max_drawdown = drawdown.min()

            mean_return = returns.mean()

            trend = self._calculate_trend(df)

            regime = self._classify_regime(
                mean_return,
                volatility,
                max_drawdown,
                trend
            )

            confidence = self._calculate_confidence(
                mean_return,
                volatility,
                max_drawdown
            )

            result = {

                "regime": regime,
                "confidence": confidence,
                "mean_return": float(mean_return),
                "volatility": float(volatility),
                "max_drawdown": float(max_drawdown),
                "trend": trend

            }

            self.logger.info(
                f"Regime detected: {regime} "
                f"(confidence: {confidence:.2f})"
            )

            return result

        except Exception as e:

            self.logger.error(
                f"Regime detection failed: {str(e)}"
            )

            raise

    # --------------------------------------------------
    # Trend calculation
    # --------------------------------------------------

    def _calculate_trend(
        self,
        df: pd.DataFrame
    ) -> str:
        """
        Detect trend using moving averages.
        """

        short_ma = df["close"].rolling(window=20).mean().iloc[-1]

        long_ma = df["close"].rolling(window=50).mean().iloc[-1]

        if short_ma > long_ma:
            return "UPTREND"

        elif short_ma < long_ma:
            return "DOWNTREND"

        else:
            return "SIDEWAYS"

    # --------------------------------------------------
    # Regime classification
    # --------------------------------------------------

    def _classify_regime(
        self,
        mean_return: float,
        volatility: float,
        max_drawdown: float,
        trend: str
    ) -> str:

        # Crash condition
        if max_drawdown <= self.crash_drawdown_threshold:
            return "CRASH"

        # Bull condition
        if (
            mean_return >= self.bull_return_threshold
            and trend == "UPTREND"
            and volatility < self.volatility_threshold
        ):
            return "BULL"

        # Bear condition
        if (
            mean_return <= self.bear_return_threshold
            and trend == "DOWNTREND"
        ):
            return "BEAR"

        return "SIDEWAYS"

    # --------------------------------------------------
    # Confidence calculation
    # --------------------------------------------------

    def _calculate_confidence(
        self,
        mean_return: float,
        volatility: float,
        max_drawdown: float
    ) -> float:
        """
        Confidence score (0 to 1)
        """

        score = (
            abs(mean_return) * 10 +
            abs(max_drawdown) * 5 +
            volatility * 5
        )

        return float(min(score, 1.0))
