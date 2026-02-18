import yfinance as yf
import pandas as pd
from typing import Optional

from utils.logger import LoggerManager
from backend.config import config
from backend.utils.validation import validate_stock_symbol


class StockFetcher:
    """
    Fetch stock price data from yfinance.
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(self.__class__.__name__)

        self.default_period = config.get_setting(
            "data.default_period", "1y"
        )

        self.default_interval = config.get_setting(
            "data.interval", "1d"
        )

    def fetch_stock_data(
        self,
        symbol: str,
        period: Optional[str] = None,
        interval: Optional[str] = None
    ) -> pd.DataFrame:
        """
        Fetch historical stock data.

        Parameters:
        symbol : stock ticker (e.g., AAPL)
        period : 1d, 5d, 1mo, 3mo, 6mo, 1y, 5y
        interval : 1m, 5m, 1h, 1d

        Returns:
        DataFrame with OHLCV data
        """

        try:

            validate_stock_symbol(symbol)

            period = period or self.default_period
            interval = interval or self.default_interval

            self.logger.info(
                f"Fetching data for {symbol} "
                f"period={period} interval={interval}"
            )

            ticker = yf.Ticker(symbol)

            df = ticker.history(
                period=period,
                interval=interval
            )

            if df.empty:

                self.logger.warning(
                    f"No data found for symbol: {symbol}"
                )

                raise ValueError(
                    f"No data found for symbol: {symbol}"
                )

            df = self._process_dataframe(df, symbol)

            self.logger.info(
                f"Fetched {len(df)} rows for {symbol}"
            )

            return df

        except Exception as e:

            self.logger.error(
                f"Error fetching stock data: {str(e)}"
            )

            raise

    def fetch_multiple_stocks(
        self,
        symbols: list,
        period: Optional[str] = None,
        interval: Optional[str] = None
    ) -> dict:
        """
        Fetch data for multiple stocks.
        """

        results = {}

        for symbol in symbols:

            try:

                results[symbol] = self.fetch_stock_data(
                    symbol,
                    period,
                    interval
                )

            except Exception as e:

                self.logger.error(
                    f"Failed to fetch {symbol}: {str(e)}"
                )

                results[symbol] = None

        return results

    def _process_dataframe(
        self,
        df: pd.DataFrame,
        symbol: str
    ) -> pd.DataFrame:
        """
        Clean and standardize dataframe.
        """

        df = df.copy()

        df.reset_index(inplace=True)

        df["symbol"] = symbol

        df.rename(columns={
            "Date": "date",
            "Open": "open",
            "High": "high",
            "Low": "low",
            "Close": "close",
            "Volume": "volume"
        }, inplace=True)

        df = df[
            [
                "date",
                "symbol",
                "open",
                "high",
                "low",
                "close",
                "volume"
            ]
        ]

        return df
