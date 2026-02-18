import pandas as pd
import numpy as np
from typing import Optional

from utils.logger import LoggerManager


class FeatureEngineer:
    """
    Creates machine learning features from stock data.
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(
            self.__class__.__name__
        )

    # =====================================================
    # MAIN PIPELINE METHOD (PRIMARY)
    # =====================================================

    def generate_features(
        self,
        df: pd.DataFrame
    ) -> pd.DataFrame:
        """
        Main feature engineering pipeline.

        Parameters:
        df : DataFrame with OHLCV stock data

        Returns:
        DataFrame with ML features
        """

        try:

            if df is None or df.empty:

                raise ValueError(
                    "Input DataFrame is empty"
                )

            self.logger.info(
                f"Starting feature engineering. "
                f"Rows: {len(df)}"
            )

            df = df.copy()

            df = self._calculate_returns(df)

            df = self._calculate_log_returns(df)

            df = self._calculate_volatility(df)

            df = self._calculate_moving_averages(df)

            df = self._calculate_momentum(df)

            df = self._calculate_price_ratios(df)

            df = self._drop_na_rows(df)

            self.logger.info(
                f"Feature engineering complete. "
                f"Rows: {len(df)}"
            )

            return df

        except Exception as e:

            self.logger.error(
                f"Feature engineering failed: {str(e)}"
            )

            raise

    # =====================================================
    # STANDARDIZED INTERFACE METHOD (IMPORTANT FIX)
    # =====================================================

    def generate(
        self,
        df: pd.DataFrame
    ) -> pd.DataFrame:
        """
        Standard interface method used by services layer.

        This keeps architecture consistent:

        fetcher.fetch_stock_data()
        feature_engineer.generate()
        engine.predict()
        """

        return self.generate_features(df)

    # =====================================================
    # FEATURE CALCULATIONS
    # =====================================================

    def _calculate_returns(
        self,
        df: pd.DataFrame
    ) -> pd.DataFrame:

        df["returns"] = df["close"].pct_change()

        return df

    def _calculate_log_returns(
        self,
        df: pd.DataFrame
    ) -> pd.DataFrame:

        df["log_returns"] = np.log(
            df["close"] / df["close"].shift(1)
        )

        return df

    def _calculate_volatility(
        self,
        df: pd.DataFrame,
        window: int = 20
    ) -> pd.DataFrame:

        df["volatility"] = (
            df["returns"]
            .rolling(window)
            .std()
        )

        return df

    def _calculate_moving_averages(
        self,
        df: pd.DataFrame
    ) -> pd.DataFrame:

        df["ma_20"] = (
            df["close"]
            .rolling(20)
            .mean()
        )

        df["ma_50"] = (
            df["close"]
            .rolling(50)
            .mean()
        )

        df["ma_200"] = (
            df["close"]
            .rolling(200)
            .mean()
        )

        return df

    def _calculate_momentum(
        self,
        df: pd.DataFrame,
        window: int = 10
    ) -> pd.DataFrame:

        df["momentum"] = (
            df["close"]
            - df["close"].shift(window)
        )

        return df

    def _calculate_price_ratios(
        self,
        df: pd.DataFrame
    ) -> pd.DataFrame:

        df["price_to_ma20"] = (
            df["close"] / df["ma_20"]
        )

        df["price_to_ma50"] = (
            df["close"] / df["ma_50"]
        )

        df["price_to_ma200"] = (
            df["close"] / df["ma_200"]
        )

        return df

    def _drop_na_rows(
        self,
        df: pd.DataFrame
    ) -> pd.DataFrame:

        before = len(df)

        df = df.dropna()

        after = len(df)

        dropped = before - after

        self.logger.info(
            f"Dropped {dropped} rows due to NaN"
        )

        return df
