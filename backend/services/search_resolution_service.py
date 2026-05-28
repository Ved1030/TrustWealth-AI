import json
import os
import re
from typing import Dict, List, Optional, Tuple
from difflib import SequenceMatcher
from utils.logger import LoggerManager
from data_layer.symbol_resolver import SymbolResolver, NSE_SYMBOLS, KNOWN_CRYPTO, KNOWN_INDICES

logger = LoggerManager.get_logger("SearchResolutionService")

COMPANY_MAPPINGS_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),
    "data", "company_mappings.json"
)


class SearchResult:
    def __init__(self, symbol: str, company_name: str, exchange: str, score: float = 1.0):
        self.symbol = symbol
        self.company_name = company_name
        self.exchange = exchange
        self.score = score

    def to_dict(self) -> Dict:
        return {
            "symbol": self.symbol,
            "company_name": self.company_name,
            "exchange": self.exchange,
            "score": round(self.score, 2),
        }


class SearchResolutionService:
    def __init__(self):
        self.company_map: Dict[str, str] = {}
        self.reverse_map: Dict[str, List[str]] = {}
        self._load_mappings()

    def _load_mappings(self):
        try:
            with open(COMPANY_MAPPINGS_PATH, "r") as f:
                self.company_map = json.load(f)
            for name, symbol in self.company_map.items():
                self.reverse_map.setdefault(symbol, []).append(name)
            logger.info(f"Loaded {len(self.company_map)} company mappings")
        except Exception as e:
            logger.error(f"Failed to load company mappings: {str(e)}")
            self.company_map = {}
            self.reverse_map = {}

    def resolve(self, query: str) -> Dict:
        query = query.strip()
        if not query:
            return {"success": False, "message": "Empty query"}

        cleaned = query.upper().strip()

        exact = self._exact_match(cleaned)
        if exact:
            return {
                "success": True,
                "query": query,
                "symbol": exact.symbol,
                "company_name": exact.company_name,
                "exchange": exact.exchange,
            }

        fuzzy = self._fuzzy_match(cleaned)
        if fuzzy:
            return {
                "success": True,
                "query": query,
                "symbol": fuzzy.symbol,
                "company_name": fuzzy.company_name,
                "exchange": fuzzy.exchange,
            }

        direct = self._try_direct_symbol(cleaned)
        if direct:
            return {
                "success": True,
                "query": query,
                "symbol": direct.symbol,
                "company_name": direct.company_name,
                "exchange": direct.exchange,
            }

        return {
            "success": False,
            "message": f"'{query}' could not be resolved to any known company or symbol",
        }

    def autocomplete(self, query: str, limit: int = 6) -> List[Dict]:
        query = query.strip().upper()
        if not query or len(query) < 1:
            return self._trending(limit)

        results: List[SearchResult] = []

        for name, symbol in self.company_map.items():
            if query in name or query in symbol.replace(".NS", "").replace("-USD", ""):
                score = len(query) / max(len(name), len(symbol)) * 0.8 + 0.2
                exchange = self._detect_exchange(symbol)
                results.append(SearchResult(symbol, name, exchange, score))

        if not results:
            for name, symbol in self.company_map.items():
                ratio = SequenceMatcher(None, query, name[:len(query)]).ratio()
                if ratio > 0.5:
                    exchange = self._detect_exchange(symbol)
                    results.append(SearchResult(symbol, name, exchange, ratio))

        results.sort(key=lambda r: r.score, reverse=True)
        return [r.to_dict() for r in results[:limit]]

    def _exact_match(self, cleaned: str) -> Optional[SearchResult]:
        if cleaned in self.company_map:
            symbol = self.company_map[cleaned]
            exchange = self._detect_exchange(symbol)
            return SearchResult(symbol, cleaned, exchange)

        for name, symbol in self.company_map.items():
            if cleaned == symbol or cleaned == symbol.replace(".NS", "").replace("-USD", ""):
                exchange = self._detect_exchange(symbol)
                return SearchResult(symbol, name, exchange)

        return None

    def _fuzzy_match(self, cleaned: str) -> Optional[SearchResult]:
        best_score = 0
        best = None

        for name, symbol in self.company_map.items():
            ratio = SequenceMatcher(None, cleaned, name).ratio()
            if ratio > best_score and ratio > 0.6:
                best_score = ratio
                exchange = self._detect_exchange(symbol)
                best = SearchResult(symbol, name, exchange, ratio)

            short = name.split(" ")[0] if " " in name else name
            if len(cleaned) >= 3 and short.startswith(cleaned[:3]):
                ratio2 = SequenceMatcher(None, cleaned, short).ratio()
                if ratio2 > best_score and ratio2 > 0.5:
                    best_score = ratio2
                    exchange = self._detect_exchange(symbol)
                    best = SearchResult(symbol, name, exchange, ratio2)

        return best

    def _try_direct_symbol(self, cleaned: str) -> Optional[SearchResult]:
        try:
            resolved = SymbolResolver.resolve(cleaned)
            if resolved:
                meta = SymbolResolver.resolve_with_meta(cleaned)
                exchange = meta[1] if meta else "unknown"
                company_name = self.reverse_map.get(resolved, [cleaned])[0]
                return SearchResult(resolved, company_name, exchange)
        except Exception:
            pass
        return None

    @staticmethod
    def _detect_exchange(symbol: str) -> str:
        if symbol.endswith(".NS"):
            return "NSE"
        if symbol.endswith(".BO"):
            return "BSE"
        if symbol.endswith("-USD"):
            return "CRYPTO"
        if symbol.startswith("^"):
            return "INDEX"
        return "US"

    @staticmethod
    def _trending(limit: int) -> List[Dict]:
        symbols = list(NSE_SYMBOLS)[:limit]
        return [
            {"symbol": f"{s}.NS", "company_name": s, "exchange": "NSE", "score": 1.0}
            for s in symbols
        ]


service = SearchResolutionService()
