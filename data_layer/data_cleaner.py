import pandas as pd
from typing import Optional

from utils.logger import LoggerManager


class DataCleaner:
    """
    Cleans stock and financial data for ML and risk analysis.
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(self.__class__.__name__)

    def clean_stock_data(
        self,
        df: pd.DataFrame
    ) -> pd.DataFrame:
        """
        Main cleaning pipeline.
        """

        try:

            if df is None or df.empty:

                raise ValueError("Input DataFrame is empty")

            self.logger.info(
                f"Starting cleaning. Rows before cleaning: {len(df)}"
            )

            df = df.copy()

            df = self._remove_duplicates(df)

            df = self._handle_missing_values(df)

            df = self._ensure_datetime(df)

            df = self._sort_by_date(df)

            df = self._validate_numeric_columns(df)

            self.logger.info(
                f"Cleaning complete. Rows after cleaning: {len(df)}"
            )

            return df

        except Exception as e:

            self.logger.error(
                f"Data cleaning failed: {str(e)}"
            )

            raise

    # ----------------------------
    # Individual cleaning steps
    # ----------------------------

    def _remove_duplicates(
        self,
        df: pd.DataFrame
    ) -> pd.DataFrame:

        before = len(df)

        df = df.drop_duplicates()

        after = len(df)

        self.logger.info(
            f"Removed {before - after} duplicate rows"
        )

        return df

    def _handle_missing_values(
        self,
        df: pd.DataFrame
    ) -> pd.DataFrame:

        missing_before = df.isnull().sum().sum()

        # Forward fill
        df = df.ffill()

        # Backward fill if needed
        df = df.bfill()

        missing_after = df.isnull().sum().sum()

        self.logger.info(
            f"Missing values before: {missing_before}, after: {missing_after}"
        )

        return df

    def _ensure_datetime(
        self,
        df: pd.DataFrame
    ) -> pd.DataFrame:

        if "date" in df.columns:

            df["date"] = pd.to_datetime(df["date"])

        return df

    def _sort_by_date(
        self,
        df: pd.DataFrame
    ) -> pd.DataFrame:

        if "date" in df.columns:

            df = df.sort_values("date")

            df = df.reset_index(drop=True)

        return df

    def _validate_numeric_columns(
        self,
        df: pd.DataFrame
    ) -> pd.DataFrame:

        numeric_columns = [
            "open",
            "high",
            "low",
            "close",
            "volume"
        ]

        for col in numeric_columns:

            if col in df.columns:

                df[col] = pd.to_numeric(
                    df[col],
                    errors="coerce"
                )

        return df
