import threading
import time
from typing import List, Dict, Any, Optional, Callable
from utils.logger import LoggerManager
from .stock_fetcher import fetcher
from .symbol_resolver import SymbolResolver
from .market_cache import cache

logger = LoggerManager.get_logger("RealtimeFetcher")

NSE_TOP = [
    "RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK",
    "LT", "SBIN", "ITC", "HCLTECH", "AXISBANK",
    "KOTAKBANK", "ASIANPAINT", "MARUTI", "SUNPHARMA",
    "TITAN", "ULTRACEMCO", "BAJFINANCE", "WIPRO",
    "ONGC", "NTPC", "POWERGRID", "ADANIENT", "ADANIPORTS",
]

US_TOP = ["AAPL", "TSLA", "MSFT", "GOOGL", "AMZN", "META", "NVDA"]

INDICES = ["^NSEI", "^BSESN", "^NSEBANK"]

CRYPTO_TOP = ["BTC-USD", "ETH-USD", "SOL-USD"]

DEFAULT_TICKER_SYMBOLS = NSE_TOP + US_TOP + ["BTC-USD", "ETH-USD"]


class RealtimeFetcher:
    def __init__(self):
        self._polling = False
        self._poll_thread: Optional[threading.Thread] = None
        self._poll_interval = 30
        self._callbacks: List[Callable] = []
        self._ticker_symbols = DEFAULT_TICKER_SYMBOLS[:]

    def get_ticker(self, symbols: Optional[List[str]] = None) -> List[Dict[str, Any]]:
        target = symbols or self._ticker_symbols
        logger.info(f"Fetching ticker for {len(target)} symbols")
        return fetcher.fetch_ticker_batch(target)

    def get_live(self, symbol: str) -> Dict[str, Any]:
        resolved = SymbolResolver.resolve(symbol)
        return fetcher.fetch_live(resolved)

    def get_history(
        self,
        symbol: str,
        range_key: str = "1M",
        period: Optional[str] = None,
        interval: Optional[str] = None,
    ) -> Dict[str, Any]:
        resolved = SymbolResolver.resolve(symbol)
        return fetcher.fetch_history(resolved, range_key, period, interval)

    def get_indices(self) -> List[Dict[str, Any]]:
        return fetcher.fetch_ticker_batch(INDICES)

    def get_crypto(self, symbols: Optional[List[str]] = None) -> List[Dict[str, Any]]:
        target = symbols or CRYPTO_TOP
        return fetcher.fetch_ticker_batch(target)

    def start_polling(self, interval: int = 30):
        if self._polling:
            logger.warning("Polling already active")
            return
        self._poll_interval = interval
        self._polling = True
        self._poll_thread = threading.Thread(target=self._poll_loop, daemon=True)
        self._poll_thread.start()
        logger.info(f"Realtime polling started (interval={interval}s)")

    def stop_polling(self):
        self._polling = False
        if self._poll_thread:
            self._poll_thread.join(timeout=5)
        logger.info("Realtime polling stopped")

    def on_ticker_update(self, callback: Callable):
        self._callbacks.append(callback)

    def set_ticker_symbols(self, symbols: List[str]):
        self._ticker_symbols = symbols

    def _poll_loop(self):
        while self._polling:
            try:
                ticker_data = self.get_ticker()
                for cb in self._callbacks:
                    try:
                        cb(ticker_data)
                    except Exception as e:
                        logger.error(f"Callback error: {str(e)}")
            except Exception as e:
                logger.error(f"Polling cycle error: {str(e)}")
            time.sleep(self._poll_interval)


realtime = RealtimeFetcher()
