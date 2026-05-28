import re
from typing import Optional, Tuple
from utils.logger import LoggerManager

logger = LoggerManager.get_logger("SymbolResolver")

NSE_SYMBOLS = {
    "RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK",
    "LT", "SBIN", "ITC", "HCLTECH", "AXISBANK",
    "KOTAKBANK", "ASIANPAINT", "MARUTI", "SUNPHARMA",
    "TITAN", "ULTRACEMCO", "BAJFINANCE", "WIPRO",
    "ONGC", "NTPC", "POWERGRID", "ADANIENT", "ADANIPORTS",
    "BAJAJFINSV", "NESTLEIND", "HINDUNILVR", "BHARTIARTL",
    "TATAMOTORS", "TATASTEEL", "JSWSTEEL", "TECHM",
    "INDUSINDBK", "COALINDIA", "GRASIM", "DIVISLAB",
    "DRREDDY", "CIPLA", "APOLLOHOSP", "EICHERMOT",
    "BRITANNIA", "BPCL", "HINDALCO", "SBILIFE",
    "BAJAJ-AUTO", "HEROMOTOCO", "M&M", "SHREECEM",
    "HDFCLIFE", "TATACONSUM", "UPL", "NTPC",
}

KNOWN_INDICES = {
    "^NSEI": "NIFTY 50",
    "^BSESN": "SENSEX",
    "^NSEBANK": "BANKNIFTY",
    "^CNXIT": "NIFTY IT",
    "^MIDCP": "NIFTY MIDCAP 100",
    "^SMLCP": "NIFTY SMALLCAP 100",
    "NIFTY": "^NSEI",
    "SENSEX": "^BSESN",
    "BANKNIFTY": "^NSEBANK",
}

KNOWN_CRYPTO = {
    "BTC": "BTC-USD",
    "ETH": "ETH-USD",
    "USDT": "USDT-USD",
    "BNB": "BNB-USD",
    "SOL": "SOL-USD",
    "XRP": "XRP-USD",
    "ADA": "ADA-USD",
    "DOGE": "DOGE-USD",
    "DOT": "DOT-USD",
    "MATIC": "MATIC-USD",
    "SHIB": "SHIB-USD",
    "AVAX": "AVAX-USD",
    "LINK": "LINK-USD",
    "UNI": "UNI-USD",
    "ATOM": "ATOM-USD",
}

class SymbolResolver:
    SUFFIX_NS = ".NS"
    SUFFIX_BO = ".BO"
    SUFFIX_USD = "-USD"

    @classmethod
    def resolve(cls, raw_symbol: str) -> str:
        raw_symbol = raw_symbol.strip().upper()

        resolved = cls._try_crypto(raw_symbol)
        if resolved:
            return resolved

        resolved = cls._try_index(raw_symbol)
        if resolved:
            return resolved

        resolved = cls._try_bse(raw_symbol)
        if resolved:
            return resolved

        resolved = cls._try_nse(raw_symbol)
        if resolved:
            return resolved

        resolved = cls._try_us(raw_symbol)
        if resolved:
            return resolved

        logger.info(f"No rules matched {raw_symbol}, using as-is")
        return raw_symbol

    @classmethod
    def resolve_with_meta(cls, raw_symbol: str) -> Tuple[str, str]:
        raw_symbol = raw_symbol.strip().upper()

        if raw_symbol in KNOWN_CRYPTO.values() or raw_symbol in KNOWN_CRYPTO:
            sym = cls.resolve(raw_symbol)
            return sym, "crypto"

        if raw_symbol in KNOWN_INDICES or raw_symbol in KNOWN_INDICES.values():
            sym = cls.resolve(raw_symbol)
            return sym, "index"

        if raw_symbol.endswith(cls.SUFFIX_BO):
            return raw_symbol, "bse"

        if raw_symbol.endswith(cls.SUFFIX_NS) or cls._is_known_nse(raw_symbol):
            sym = raw_symbol if raw_symbol.endswith(cls.SUFFIX_NS) else f"{raw_symbol}{cls.SUFFIX_NS}"
            return sym, "nse"

        return cls.resolve(raw_symbol), "unknown"

    @classmethod
    def _try_crypto(cls, symbol: str) -> Optional[str]:
        if symbol in KNOWN_CRYPTO:
            return KNOWN_CRYPTO[symbol]
        if symbol.endswith(cls.SUFFIX_USD):
            return symbol
        return None

    @classmethod
    def _try_index(cls, symbol: str) -> Optional[str]:
        if symbol in KNOWN_INDICES:
            val = KNOWN_INDICES[symbol]
            if val.startswith("^"):
                return val
            return symbol
        if symbol.startswith("^"):
            return symbol
        return None

    @classmethod
    def _try_bse(cls, symbol: str) -> Optional[str]:
        if symbol.endswith(cls.SUFFIX_BO):
            return symbol
        return None

    @classmethod
    def _try_nse(cls, symbol: str) -> Optional[str]:
        if symbol.endswith(cls.SUFFIX_NS):
            return symbol
        base = symbol.replace(cls.SUFFIX_NS, "").replace(cls.SUFFIX_BO, "")
        if base in NSE_SYMBOLS:
            return f"{base}{cls.SUFFIX_NS}"
        return None

    @classmethod
    def _try_us(cls, symbol: str) -> Optional[str]:
        pattern = re.compile(r"^[A-Z]{1,5}$")
        if pattern.match(symbol):
            return symbol
        return None

    @classmethod
    def _is_known_nse(cls, symbol: str) -> bool:
        base = symbol.replace(cls.SUFFIX_NS, "").replace(cls.SUFFIX_BO, "")
        return base in NSE_SYMBOLS

    @classmethod
    def is_crypto(cls, symbol: str) -> bool:
        s = symbol.strip().upper()
        return s in KNOWN_CRYPTO or s.endswith(cls.SUFFIX_USD)

    @classmethod
    def is_index(cls, symbol: str) -> bool:
        s = symbol.strip().upper()
        return s.startswith("^") or s in KNOWN_INDICES

    @classmethod
    def get_display_name(cls, raw_symbol: str) -> str:
        raw_symbol = raw_symbol.strip().upper()
        if raw_symbol in KNOWN_INDICES:
            val = KNOWN_INDICES[raw_symbol]
            if not val.startswith("^"):
                return val
        if raw_symbol in KNOWN_CRYPTO:
            return raw_symbol
        return raw_symbol.replace(cls.SUFFIX_NS, "").replace(cls.SUFFIX_BO, "")
