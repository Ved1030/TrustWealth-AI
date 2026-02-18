"""
Anomaly Detector Engine
=======================

Purpose:
Detect abnormal stock behavior.

Detects:
- Sudden price spikes
- Sudden crashes
- Abnormal volatility

USP:
Risk protection layer
"""

from typing import Dict, List

import pandas as pd
import numpy as np

from utils.logger import LoggerManager


class AnomalyDetector:
    """
    Detects anomalies in stock price behavior
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(
            self.__class__.__name__
        )

        # thresholds
        self.spike_threshold = 0.08   # 8%
        self.crash_threshold = -0.08  # -8%
        self.volatility_threshold = 0.05

    # --------------------------------------------------
    # Main detection function
    # --------------------------------------------------

    def detect_anomalies(
        self,
        price_data: pd.DataFrame
    ) -> Dict:

        try:

            self.logger.info(
                "Running anomaly detection"
            )

            prices = self._get_close_prices(price_data)

            returns = prices.pct_change().dropna()

            anomalies = []

            # Detect spikes and crashes

            for i in range(len(returns)):

                change = returns.iloc[i]

                if change >= self.spike_threshold:

                    anomalies.append({

                        "type": "SPIKE",

                        "change_percent":
                            float(round(change * 100, 2)),

                        "index": int(i)

                    })

                elif change <= self.crash_threshold:

                    anomalies.append({

                        "type": "CRASH",

                        "change_percent":
                            float(round(change * 100, 2)),

                        "index": int(i)

                    })

            # Volatility anomaly

            volatility = returns.std()

            volatility_anomaly = (
                volatility > self.volatility_threshold
            )

            risk_level = self._classify_risk(
                anomalies,
                volatility_anomaly
            )

            result = {

                      "anomaly_detected":
                       bool(len(anomalies) > 0 or volatility_anomaly),

                      "anomaly_count":
                       int(len(anomalies)),

                      "volatility":
                       float(round(volatility, 4)),

                      "volatility_anomaly":
                       bool(volatility_anomaly),
                       
                "risk_level":
                    risk_level,

                "anomalies":
                    anomalies,

                "recommendation":
                    self._generate_recommendation(
                        risk_level
                    )

            }

            self.logger.info(
                "Anomaly detection completed"
            )

            return result

        except Exception as e:

            self.logger.error(
                f"Anomaly detection failed: {str(e)}"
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
    # Risk classification
    # --------------------------------------------------

    def _classify_risk(
        self,
        anomalies: List,
        volatility_anomaly: bool
    ) -> str:

        if volatility_anomaly or len(anomalies) > 5:

            return "HIGH"

        elif len(anomalies) > 2:

            return "MEDIUM"

        else:

            return "LOW"

    # --------------------------------------------------
    # Recommendation generator
    # --------------------------------------------------

    def _generate_recommendation(
        self,
        risk_level: str
    ) -> str:

        if risk_level == "HIGH":

            return (
                "Avoid investment until stability improves"
            )

        elif risk_level == "MEDIUM":

            return (
                "Monitor closely before investing"
            )

        else:

            return (
                "Stock behavior is stable"
            )
