from fastapi import APIRouter, Query
from utils.logger import LoggerManager
from concurrent.futures import ThreadPoolExecutor, as_completed
import yfinance as yf
import time
import math

logger = LoggerManager.get_logger("StockRoutes")

router = APIRouter(prefix="/stock", tags=["Stock"])

SYMBOL_MAP = {
    "reliance": "RELIANCE.NS", "ril": "RELIANCE.NS",
    "tcs": "TCS.NS", "infosys": "INFY.NS", "infy": "INFY.NS",
    "hdfc bank": "HDFCBANK.NS", "hdfcbank": "HDFCBANK.NS",
    "icici bank": "ICICIBANK.NS", "icicibank": "ICICIBANK.NS",
    "sbi": "SBIN.NS", "state bank of india": "SBIN.NS",
    "itc": "ITC.NS",
    "hindustan unilever": "HINDUNILVR.NS", "hul": "HINDUNILVR.NS",
    "tata motors": "TATAMOTORS.NS", "tatamotors": "TATAMOTORS.NS",
    "maruti": "MARUTI.NS", "maruti suzuki": "MARUTI.NS",
    "sun pharma": "SUNPHARMA.NS", "sunpharma": "SUNPHARMA.NS",
    "bajaj finance": "BAJFINANCE.NS", "bajfinance": "BAJFINANCE.NS",
    "bharti airtel": "BHARTIARTL.NS", "airtel": "BHARTIARTL.NS",
    "asian paints": "ASIANPAINT.NS", "asianpaint": "ASIANPAINT.NS",
    "tata steel": "TATASTEEL.NS", "tatasteel": "TATASTEEL.NS",
    "wipro": "WIPRO.NS",
    "tech mahindra": "TECHM.NS", "techm": "TECHM.NS",
    "power grid": "POWERGRID.NS", "powergrid": "POWERGRID.NS",
    "ntpc": "NTPC.NS",
    "kotak bank": "KOTAKBANK.NS", "kotakmahindra": "KOTAKBANK.NS",
    "axis bank": "AXISBANK.NS", "axisbank": "AXISBANK.NS",
    "nestle": "NESTLEIND.NS", "nestlé": "NESTLEIND.NS",
    "apple": "AAPL", "microsoft": "MSFT", "google": "GOOGL", "amazon": "AMZN",
    "meta": "META", "tesla": "TSLA", "nvidia": "NVDA",
}

KNOWN_NSE = {
    "RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "SBIN", "ITC",
    "HINDUNILVR", "TATAMOTORS", "MARUTI", "SUNPHARMA", "BAJFINANCE",
    "BHARTIARTL", "ASIANPAINT", "TATASTEEL", "WIPRO", "TECHM",
    "POWERGRID", "NTPC", "KOTAKBANK", "AXISBANK", "NESTLEIND",
    "HCLTECH", "LT", "TITAN", "ULTRACEMCO", "ADANIENT", "ADANIPORTS",
    "BAJAJFINSV", "JSWSTEEL", "INDUSINDBK", "COALINDIA", "GRASIM",
    "DIVISLAB", "DRREDDY", "CIPLA", "APOLLOHOSP", "EICHERMOT",
    "BRITANNIA", "BPCL", "HINDALCO", "SBILIFE", "BAJAJ-AUTO",
    "HEROMOTOCO", "M&M", "SHREECEM", "HDFCLIFE", "TATACONSUM", "UPL",
    "ONGC",
}


def normalize_symbol(symbol: str) -> str:
    s = symbol.strip().upper()
    if s.endswith(".NS") or s.endswith(".BO"):
        return s
    for name, sym in SYMBOL_MAP.items():
        if name.upper() == s or name.upper().replace(" ", "") == s:
            return sym
    if s in KNOWN_NSE:
        return s + ".NS"
    return s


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
def get_stock_ticker():
    now = time.time()
    if _ticker_cache["data"] and (now - _ticker_cache["ts"]) < CACHE_TTL:
        return {"success": True, "data": _ticker_cache["data"]}

    logger.info("Fetching fresh stock ticker data")
    try:
        data = _fetch_ticker_batch()
        logger.info(f"Ticker fetched: {len(data)} symbols")
        if data:
            _ticker_cache["data"] = data
            _ticker_cache["ts"] = now
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"Stock ticker batch failed: {e}")
        if _ticker_cache["data"]:
            return {"success": True, "data": _ticker_cache["data"]}
        return {"success": True, "data": []}


@router.get("/live/{symbol}")
def get_live_stock(symbol: str):
    logger.info(f"Live stock requested for {symbol}")
    resolved = normalize_symbol(symbol)
    try:
        ticker = yf.Ticker(resolved)
        price, prev_close = _get_fast_price(ticker)
        if price is None:
            price, prev_close = _get_history_price(ticker, resolved)
        if price is None or price <= 0:
            return {"success": False, "symbol": symbol, "message": "No live data", "data": []}
        if prev_close is None or prev_close <= 0:
            prev_close = price
        change = round(price - prev_close, 2)
        change_pct = round((change / prev_close * 100) if prev_close != 0 else 0.0, 2)
        return {
            "success": True,
            "data": {
                "symbol": symbol,
                "price": round(price, 2),
                "change": change,
                "change_percent": change_pct,
            },
        }
    except Exception as e:
        logger.error(f"Live stock failed for {symbol}: {e}")
        return {"success": False, "symbol": symbol, "message": str(e), "data": []}


@router.get("/history/{symbol}")
def get_stock_history(symbol: str, range: str = Query("1M", description="1D, 5D, 1M, 3M, 6M, 1Y")):
    logger.info(f"Stock history requested for {symbol} range={range}")

    period_map = {
        "1D": "5d", "5D": "5d", "1M": "1mo", "3M": "3mo",
        "6M": "6mo", "1Y": "1y",
    }
    interval_map = {
        "1D": "1m", "5D": "5m", "1M": "30m", "3M": "1d",
        "6M": "1d", "1Y": "1d",
    }

    p = period_map.get(range, "1mo")
    i = interval_map.get(range, "30m")
    resolved = normalize_symbol(symbol)

    try:
        ticker = yf.Ticker(resolved)
        df = ticker.history(period=p, interval=i, auto_adjust=True)

        if df is None or df.empty:
            return {"success": True, "symbol": symbol, "data": []}

        close_col = next((c for c in ("Close", "close", "Adj Close") if c in df.columns), None)
        if close_col is None:
            return {"success": True, "symbol": symbol, "data": []}

        records = []
        for idx, row in df.iterrows():
            date_str = str(idx)
            if hasattr(idx, "strftime"):
                date_str = idx.strftime("%Y-%m-%d %H:%M")
            pv = float(row[close_col])
            if math.isnan(pv) or math.isinf(pv):
                continue
            records.append({
                "date": date_str,
                "price": round(pv, 2),
            })

        return {"success": True, "symbol": symbol, "data": records}
    except Exception as e:
        logger.error(f"History fetch failed for {resolved}: {e}")
        return {"success": False, "symbol": symbol, "message": str(e), "data": []}
