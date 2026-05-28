import time
from typing import Optional, List, Dict, Any
import pandas as pd
import yfinance as yf
from concurrent.futures import ThreadPoolExecutor, as_completed

from utils.logger import LoggerManager
from backend.config import config
from .symbol_resolver import SymbolResolver
from .market_cache import cache

logger = LoggerManager.get_logger("StockFetcher")

EMPTY_RESPONSE = {
    "success": False,
    "message": "No market data available",
    "data": [],
}

PERIOD_MAP = {
    "1D": "1d", "5D": "5d", "1M": "1mo", "3M": "3mo",
    "6M": "6mo", "1Y": "1y", "2Y": "2y", "5Y": "5y", "MAX": "max",
}

INTERVAL_MAP = {
    "1m": "1m", "5m": "5m", "15m": "15m", "1h": "60m",
    "1d": "1d", "1wk": "1wk",
}

RANGE_INTERVAL = {
    "1D": ("1d", "1m"),
    "5D": ("5d", "5m"),
    "1M": ("1mo", "30m"),
    "3M": ("3mo", "1d"),
    "6M": ("6mo", "1d"),
    "1Y": ("1y", "1d"),
}


class StockFetcher:
    def __init__(self):
        self.default_period = config.get_setting("data.default_period", "1y")
        self.default_interval = config.get_setting("data.interval", "1d")
        self.max_retries = 2
        self.request_timeout = 30
        self.cache_ttl_live = 30
        self.cache_ttl_history = 300

    def fetch_live(self, symbol: str) -> Dict[str, Any]:
        resolved = SymbolResolver.resolve(symbol)
        cache_key = f"live:{resolved}"

        cached = cache.get(cache_key)
        if cached is not None:
            return cached

        logger.info(f"Fetching {resolved}")
        try:
            df = self._safe_history(resolved, period="5d", interval="1d")
            if df is None or df.empty or len(df) < 2:
                logger.warning(f"No data found for {resolved}")
                result = self._empty_live_response(resolved)
                cache.set(cache_key, result, ttl=self.cache_ttl_live)
                return result

            result = self._build_live_response(resolved, df)
            cache.set(cache_key, result, ttl=self.cache_ttl_live)
            return result

        except Exception as e:
            logger.error(f"Error fetching {resolved}: {str(e)}")
            return self._empty_live_response(resolved)

    def fetch_history(
        self,
        symbol: str,
        range_key: str = "1M",
        period: Optional[str] = None,
        interval: Optional[str] = None,
    ) -> Dict[str, Any]:
        resolved = SymbolResolver.resolve(symbol)
        cache_key = f"history:{resolved}:{range_key}:{period or ''}:{interval or ''}"

        cached = cache.get(cache_key)
        if cached is not None:
            return cached

        logger.info(f"Fetching history for {resolved} range={range_key}")

        try:
            if period and interval:
                p, i = period, interval
            else:
                p, i = RANGE_INTERVAL.get(range_key, ("6mo", "1d"))

            df = self._safe_history(resolved, period=p, interval=i)
            if df is None or df.empty:
                logger.warning(f"No history data for {resolved}")
                result = {
                    "success": True,
                    "symbol": resolved,
                    "data": [],
                }
                cache.set(cache_key, result, ttl=self.cache_ttl_history)
                return result

            records = self._df_to_records(df, resolved)
            result = {
                "success": True,
                "symbol": resolved,
                "data": records,
            }
            cache.set(cache_key, result, ttl=self.cache_ttl_history)
            return result

        except Exception as e:
            logger.error(f"History error for {resolved}: {str(e)}")
            return {
                "success": False,
                "symbol": resolved,
                "message": str(e),
                "data": [],
            }

    def fetch_stock_data(
        self,
        symbol: str,
        period: Optional[str] = None,
        interval: Optional[str] = None,
    ) -> Optional[pd.DataFrame]:
        resolved = SymbolResolver.resolve(symbol)
        p = period or self.default_period
        i = interval or self.default_interval
        logger.info(f"fetch_stock_data [{resolved}] period={p} interval={i}")
        try:
            df = self._safe_history(resolved, period=p, interval=i)
            if df is None or df.empty:
                logger.warning(f"No data found for {resolved} in fetch_stock_data")
                return None
            return self._process_dataframe(df, resolved)
        except Exception as e:
            logger.error(f"fetch_stock_data failed for {resolved}: {str(e)}")
            return None

    def fetch_multiple_stocks(
        self,
        symbols: list,
        period: Optional[str] = None,
        interval: Optional[str] = None,
    ) -> dict:
        results = {}
        for symbol in symbols:
            try:
                results[symbol] = self.fetch_stock_data(symbol, period, interval)
            except Exception as e:
                logger.error(f"Failed to fetch {symbol}: {str(e)}")
                results[symbol] = None
        return results

    def _process_dataframe(
        self, df: pd.DataFrame, symbol: str
    ) -> pd.DataFrame:
        df = df.copy()
        df.reset_index(inplace=True)
        df["symbol"] = symbol
        rename_map = {
            "Date": "date", "Open": "open", "High": "high",
            "Low": "low", "Close": "close", "Volume": "volume",
            "Datetime": "date",
        }
        df.rename(columns=rename_map, inplace=True)
        cols = [c for c in ["date", "symbol", "open", "high", "low", "close", "volume"] if c in df.columns]
        return df[cols]

    def fetch_ticker_batch(
        self, symbols: List[str], max_workers: int = 10
    ) -> List[Dict[str, Any]]:
        results = []
        with ThreadPoolExecutor(max_workers=max_workers) as executor:
            futures = {
                executor.submit(self.fetch_live, sym): sym for sym in symbols
            }
            for future in as_completed(futures):
                data = future.result()
                sym = futures[future]
                if data.get("success"):
                    results.append(data)
                else:
                    logger.warning(f"Skipping {sym} in ticker batch: no data")
        results.sort(key=lambda x: x.get("symbol", ""))
        return results

    def fetch_multi_history(
        self, symbols: List[str], range_key: str = "1M"
    ) -> Dict[str, Any]:
        combined = {}
        for sym in symbols:
            try:
                combined[sym] = self.fetch_history(sym, range_key)
            except Exception as e:
                logger.warning(f"Skipping {sym} in multi history: {str(e)}")
                combined[sym] = EMPTY_RESPONSE
        return combined

    def _safe_history(
        self,
        symbol: str,
        period: str,
        interval: str,
    ) -> Optional[pd.DataFrame]:
        last_error = None

        for attempt in range(self.max_retries + 1):
            try:
                ticker = yf.Ticker(symbol)
                df = ticker.history(period=period, interval=interval, auto_adjust=True)
                if df is not None and not df.empty:
                    return df
            except Exception as e:
                last_error = e
                if attempt < self.max_retries:
                    wait = (attempt + 1) * 1
                    logger.warning(
                        f"Retry {attempt + 1}/{self.max_retries} for {symbol} "
                        f"after {wait}s: {str(e)}"
                    )
                    time.sleep(wait)

        if last_error:
            logger.error(f"All retries failed for {symbol}: {str(last_error)}")
        else:
            logger.warning(f"No data for {symbol} after {self.max_retries + 1} attempts")
        return None

    def _build_live_response(self, symbol: str, df: pd.DataFrame) -> Dict[str, Any]:
        try:
            close_col = self._find_col(df, ["Close", "close", "Adj Close"])
            high_col = self._find_col(df, ["High", "high"])
            low_col = self._find_col(df, ["Low", "low"])
            volume_col = self._find_col(df, ["Volume", "volume"])

            price = float(df[close_col].iloc[-1])
            prev_close = float(df[close_col].iloc[-2])
            change = price - prev_close
            change_pct = (change / prev_close) * 100 if prev_close != 0 else 0.0

            timestamp = str(df.index[-1]) if hasattr(df.index[-1], "strftime") else str(df.index[-1])

            return {
                "success": True,
                "symbol": symbol,
                "price": round(price, 2),
                "change": round(change, 2),
                "change_percent": round(change_pct, 2),
                "high": round(float(df[high_col].iloc[-1]), 2) if high_col else round(price, 2),
                "low": round(float(df[low_col].iloc[-1]), 2) if low_col else round(price, 2),
                "volume": int(df[volume_col].iloc[-1]) if volume_col else 0,
                "timestamp": timestamp,
            }
        except Exception as e:
            logger.error(f"Error building live response for {symbol}: {str(e)}")
            return self._empty_live_response(symbol)

    def _empty_live_response(self, symbol: str) -> Dict[str, Any]:
        return {
            "success": False,
            "symbol": symbol,
            "message": "No market data available",
            "data": [],
        }

    def _df_to_records(self, df: pd.DataFrame, symbol: str) -> List[Dict[str, Any]]:
        records = []
        close_col = self._find_col(df, ["Close", "close", "Adj Close"])

        for idx, row in df.iterrows():
            date_str = str(idx)
            if hasattr(idx, "strftime"):
                date_str = idx.strftime("%Y-%m-%d %H:%M")
            records.append({
                "date": date_str,
                "price": float(row[close_col]) if close_col else float(row.iloc[0]),
            })
        return records

    @staticmethod
    def _find_col(df: pd.DataFrame, candidates: List[str]) -> Optional[str]:
        for col in candidates:
            if col in df.columns:
                return col
        return None


fetcher = StockFetcher()
