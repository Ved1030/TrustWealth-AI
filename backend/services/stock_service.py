from typing import Optional, List, Dict, Any
from data_layer.stock_fetcher import fetcher, EMPTY_RESPONSE
from data_layer.symbol_resolver import SymbolResolver


class StockService:
    def fetch_stock(self, symbol: str) -> Optional[Dict[str, Any]]:
        result = fetcher.fetch_live(symbol)
        if result.get("success"):
            return result
        return None

    def fetch_live(self, symbol: str) -> Dict[str, Any]:
        return fetcher.fetch_live(symbol)

    def fetch_history(
        self,
        symbol: str,
        range_key: str = "1M",
        period: Optional[str] = None,
        interval: Optional[str] = None,
    ) -> Dict[str, Any]:
        return fetcher.fetch_history(symbol, range_key, period, interval)

    def fetch_multiple(
        self, symbols: List[str]
    ) -> List[Dict[str, Any]]:
        return fetcher.fetch_ticker_batch(symbols)

    def fetch_indices(self) -> List[Dict[str, Any]]:
        from data_layer.realtime_fetcher import INDICES
        return fetcher.fetch_ticker_batch(INDICES)

    def normalize_symbol(self, symbol: str) -> str:
        return SymbolResolver.resolve(symbol)


service = StockService()
