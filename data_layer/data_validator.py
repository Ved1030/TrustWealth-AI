import pandas as pd
import numpy as np
from typing import Dict

from utils.logger import LoggerManager


class DataValidator:
    """
    Validates stock data and detects anomalies and quality issues.
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(self.__class__.__name__)

    def validate_stock_data(
        self,
        df: pd.DataFrame
    ) -> Dict:
        """
        Main validation pipeline.

        Returns validation report and quality score.
        """

        try:

            if df is None or df.empty:
                raise ValueError("DataFrame is empty")

            self.logger.info("Starting data validation")

            report = {}

            report["row_count"] = len(df)

            report["missing_values"] = self._check_missing_values(df)

            report["duplicate_rows"] = self._check_duplicates(df)

            report["invalid_prices"] = self._check_invalid_prices(df)

            report["anomalies"] = self._detect_anomalies(df)

            report["quality_score"] = self._calculate_quality_score(report)

            self.logger.info(
                f"Validation complete. Quality score: {report['quality_score']:.2f}"
            )

            return report

        except Exception as e:

            self.logger.error(f"Validation failed: {str(e)}")

            raise

    # -----------------------------------
    # Individual validation checks
    # -----------------------------------

    def _check_missing_values(
        self,
        df: pd.DataFrame
    ) -> int:

        missing = df.isnull().sum().sum()

        self.logger.info(f"Missing values: {missing}")

        return int(missing)

    def _check_duplicates(
        self,
        df: pd.DataFrame
    ) -> int:

        duplicates = df.duplicated().sum()

        self.logger.info(f"Duplicate rows: {duplicates}")

        return int(duplicates)

    def _check_invalid_prices(
        self,
        df: pd.DataFrame
    ) -> int:

        invalid = 0

        price_columns = ["open", "high", "low", "close"]

        for col in price_columns:

            if col in df.columns:

                invalid += (df[col] <= 0).sum()

        self.logger.info(f"Invalid price values: {invalid}")

        return int(invalid)

    def _detect_anomalies(
        self,
        df: pd.DataFrame
    ) -> int:

        if "close" not in df.columns:
            return 0

        returns = df["close"].pct_change().dropna()

        mean = returns.mean()

        std = returns.std()

        threshold = 3 * std

        anomalies = ((returns - mean).abs() > threshold).sum()

        self.logger.info(f"Detected anomalies: {anomalies}")

        return int(anomalies)

    def _calculate_quality_score(
        self,
        report: Dict
    ) -> float:
        """
        Calculate quality score from 0 to 100
        """

        penalty = (
            report["missing_values"] * 0.5 +
            report["duplicate_rows"] * 1 +
            report["invalid_prices"] * 2 +
            report["anomalies"] * 1.5
        )

        score = max(0, 100 - penalty)

        return score
