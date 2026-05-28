import time
import threading
from typing import Any, Optional
from utils.logger import LoggerManager

logger = LoggerManager.get_logger("MarketCache")


class MarketCache:
    _instance = None
    _lock = threading.Lock()

    def __new__(cls):
        if cls._instance is None:
            with cls._lock:
                if cls._instance is None:
                    cls._instance = super().__new__(cls)
                    cls._instance._initialize()
        return cls._instance

    def _initialize(self):
        self._store = {}
        self._ttl = {}
        self._default_ttl = 60
        self._cleanup_interval = 300
        self._last_cleanup = time.time()

    def get(self, key: str) -> Optional[Any]:
        self._lazy_cleanup()
        if key not in self._store:
            return None
        if self._is_expired(key):
            self._remove(key)
            return None
        return self._store[key]

    def set(self, key: str, value: Any, ttl: Optional[int] = None) -> None:
        self._store[key] = value
        self._ttl[key] = time.time() + (ttl or self._default_ttl)

    def _is_expired(self, key: str) -> bool:
        return time.time() > self._ttl.get(key, 0)

    def _remove(self, key: str) -> None:
        self._store.pop(key, None)
        self._ttl.pop(key, None)

    def _lazy_cleanup(self) -> None:
        now = time.time()
        if now - self._last_cleanup < self._cleanup_interval:
            return
        expired = [k for k in self._store if self._is_expired(k)]
        for k in expired:
            self._remove(k)
        if expired:
            logger.debug(f"Cleaned {len(expired)} expired cache entries")
        self._last_cleanup = now

    def invalidate(self, key: str) -> None:
        self._remove(key)

    def invalidate_all(self) -> None:
        self._store.clear()
        self._ttl.clear()
        logger.info("Cache invalidated")

    @property
    def size(self) -> int:
        return len(self._store)

    def set_default_ttl(self, ttl: int) -> None:
        self._default_ttl = ttl


cache = MarketCache()
