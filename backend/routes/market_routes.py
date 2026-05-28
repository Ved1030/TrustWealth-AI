from fastapi import APIRouter
from utils.logger import LoggerManager
from concurrent.futures import ThreadPoolExecutor, as_completed
import yfinance as yf
import time
import math

logger = LoggerManager.get_logger("MarketRoutes")

router = APIRouter(prefix="/market", tags=["Market"])

DEFAULT_TICKERS = [
    "RELIANCE.NS", "TCS.NS", "INFY.NS", "HDFCBANK.NS", "ICICIBANK.NS",
    "SBIN.NS", "LT.NS", "BAJFINANCE.NS", "AXISBANK.NS",
    "BTC-USD", "ETH-USD",
    "AAPL", "MSFT", "GOOGL",
]

_ticker_cache = {"data": None, "ts": 0.0}
CACHE_TTL = 15


def _get_fast_price(ticker):
    try:
        fast = ticker.fast_info
        price = None
        for key in ("lastPrice", "last_price", "regularMarketPrice", "regular_market_price"):
            try:
                v = fast.get(key) if hasattr(fast, "get") else getattr(fast, key, None)
                if v is not None:
                    fv = float(v)
                    if fv > 0 and not math.isnan(fv) and not math.isinf(fv):
                        price = fv
                        break
            except Exception:
                continue
        prev = None
        for key in ("regularMarketPreviousClose", "previousClose", "previous_close"):
            try:
                v = fast.get(key) if hasattr(fast, "get") else getattr(fast, key, None)
                if v is not None:
                    fv = float(v)
                    if fv > 0 and not math.isnan(fv) and not math.isinf(fv):
                        prev = fv
                        break
            except Exception:
                continue
        if price is not None:
            return price, prev
    except Exception:
        pass
    return None, None


def _get_history_price(ticker, symbol):
    df1 = ticker.history(period="1d", interval="1m")
    if df1 is not None and not df1.empty:
        close_col = next((c for c in ("Close", "close", "Adj Close") if c in df1.columns), None)
        if close_col:
            price = float(df1[close_col].iloc[-1])
            if price > 0 and not math.isnan(price) and not math.isinf(price):
                first = float(df1[close_col].iloc[0])
                prev = first if first > 0 else None
                return price, prev

    df2 = ticker.history(period="2d")
    if df2 is not None and not df2.empty:
        close_col = next((c for c in ("Close", "close", "Adj Close") if c in df2.columns), None)
        if close_col:
            price = float(df2[close_col].iloc[-1])
            if price > 0 and not math.isnan(price) and not math.isinf(price):
                prev = float(df2[close_col].iloc[-2]) if len(df2) >= 2 else None
                if prev is not None and (prev <= 0 or math.isnan(prev) or math.isinf(prev)):
                    prev = None
                return price, prev

    return None, None


def _fetch_one(symbol: str):
    try:
        ticker = yf.Ticker(symbol)

        price, prev_close = _get_fast_price(ticker)
        if price is None:
            price, prev_close = _get_history_price(ticker, symbol)

        if price is None or price <= 0:
            logger.warning(f"Invalid price for {symbol}: {price}")
            return None

        if prev_close is None or prev_close <= 0:
            prev_close = price

        change = round(price - prev_close, 2)
        change_pct = round((change / prev_close * 100) if prev_close != 0 else 0.0, 2)

        logger.info(f"{symbol}: price={price}, prev={prev_close}, chg={change_pct}%")
        return {
            "symbol": symbol.replace(".NS", ""),
            "price": round(price, 2),
            "change": change,
            "change_percent": change_pct,
        }
    except Exception as e:
        logger.warning(f"Ticker fetch failed for {symbol}: {e}")
        return None


def _fetch_ticker_batch():
    results = []
    with ThreadPoolExecutor(max_workers=8) as ex:
        fut_map = {ex.submit(_fetch_one, sym): sym for sym in DEFAULT_TICKERS}
        for fut in as_completed(fut_map):
            try:
                data = fut.result(timeout=20)
                if data:
                    results.append(data)
            except Exception as e:
                sym = fut_map[fut]
                logger.warning(f"Ticker timeout/fail for {sym}: {e}")
    results.sort(key=lambda x: x.get("symbol", ""))
    return results


@router.get("/ticker")
def get_market_ticker():
    now = time.time()
    if _ticker_cache["data"] and (now - _ticker_cache["ts"]) < CACHE_TTL:
        return {"success": True, "data": _ticker_cache["data"]}

    logger.info("Fetching fresh market ticker data")
    try:
        data = _fetch_ticker_batch()
        logger.info(f"Ticker fetched: {len(data)} symbols")
        if data:
            _ticker_cache["data"] = data
            _ticker_cache["ts"] = now
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"Market ticker batch failed: {e}")
        if _ticker_cache["data"]:
            return {"success": True, "data": _ticker_cache["data"]}
        return {"success": True, "data": []}


@router.get("/indices")
def get_market_indices():
    logger.info("Market indices requested")
    try:
        indices_data = _fetch_ticker_batch_for_indices()
        return {"success": True, "data": indices_data}
    except Exception as e:
        logger.error(f"Indices fetch failed: {str(e)}")
        return {"success": False, "message": "Indices data unavailable", "data": []}


def _fetch_ticker_batch_for_indices():
    symbols = {"^NSEI": "NIFTY 50", "^BSESN": "SENSEX", "^NSEBANK": "BANKNIFTY"}
    results = []
    for yahoo_sym, display_name in symbols.items():
        try:
            ticker = yf.Ticker(yahoo_sym)
            price, prev_close = _get_fast_price(ticker)
            if price is None:
                price, prev_close = _get_history_price(ticker, yahoo_sym)
            if price is None or price <= 0:
                continue
            if prev_close is None or prev_close <= 0:
                prev_close = price
            change = round(price - prev_close, 2)
            change_pct = round((change / prev_close * 100) if prev_close != 0 else 0.0, 2)
            results.append({
                "symbol": display_name,
                "price": round(price, 2),
                "change": change,
                "change_percent": change_pct,
            })
        except Exception as e:
            logger.warning(f"Index fetch failed for {yahoo_sym}: {e}")
    return results


@router.get("/sentiment")
def get_market_sentiment():
    from backend.services.sentiment_service import service as sentiment_service
    logger.info("Market sentiment requested")
    try:
        result = sentiment_service.get_trending_sentiment(
            ["RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "AAPL", "TSLA"]
        )
        return result
    except Exception as e:
        logger.error(f"Market sentiment failed: {str(e)}")
        return {"success": False, "market_sentiment": 50, "market_label": "Neutral", "data": []}


@router.get("/crypto")
def get_crypto_prices():
    logger.info("Crypto prices requested")
    try:
        symbols = ["BTC-USD", "ETH-USD"]
        results = []
        for sym in symbols:
            try:
                ticker = yf.Ticker(sym)
                price, prev_close = _get_fast_price(ticker)
                if price is None:
                    price, prev_close = _get_history_price(ticker, sym)
                if price is None or price <= 0:
                    continue
                if prev_close is None or prev_close <= 0:
                    prev_close = price
                change = round(price - prev_close, 2)
                change_pct = round((change / prev_close * 100) if prev_close != 0 else 0.0, 2)
                results.append({
                    "symbol": sym.replace("-USD", ""),
                    "price": round(price, 2),
                    "change": change,
                    "change_percent": change_pct,
                })
            except Exception as e:
                logger.warning(f"Crypto fetch failed for {sym}: {e}")
        return {"success": True, "data": results}
    except Exception as e:
        logger.error(f"Crypto fetch failed: {str(e)}")
        return {"success": False, "message": "Crypto data unavailable", "data": []}
