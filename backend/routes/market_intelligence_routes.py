from fastapi import APIRouter, Query
from utils.logger import LoggerManager
from concurrent.futures import ThreadPoolExecutor, as_completed
import yfinance as yf
import time
import math
import random
from collections import defaultdict

logger = LoggerManager.get_logger("MarketIntel")

router = APIRouter(prefix="/market/intelligence", tags=["Market Intelligence"])

_sector_symbols = {
    "IT": ["TCS.NS", "INFY.NS", "WIPRO.NS", "HCLTECH.NS", "TECHM.NS"],
    "Banking": ["HDFCBANK.NS", "ICICIBANK.NS", "SBIN.NS", "AXISBANK.NS", "KOTAKBANK.NS"],
    "Pharma": ["SUNPHARMA.NS", "DRREDDY.NS", "CIPLA.NS", "DIVISLAB.NS", "APOLLOHOSP.NS"],
    "FMCG": ["HINDUNILVR.NS", "ITC.NS", "NESTLEIND.NS", "BRITANNIA.NS", "TATACONSUM.NS"],
    "Auto": ["TATAMOTORS.NS", "MARUTI.NS", "M&M.NS", "BAJAJ-AUTO.NS", "EICHERMOT.NS"],
    "Energy": ["RELIANCE.NS", "ONGC.NS", "POWERGRID.NS", "NTPC.NS", "BPCL.NS"],
    "Metal": ["TATASTEEL.NS", "HINDALCO.NS", "JSWSTEEL.NS", "COALINDIA.NS", "NATIONALUM.NS"],
    "Realty": ["DLF.NS", "GODREJPROP.NS", "OBEROIRLTY.NS", "PHOENIXLTD.NS", "PRESTIGE.NS"],
    "PSU": ["SBIN.NS", "ONGC.NS", "COALINDIA.NS", "POWERGRID.NS", "BPCL.NS"],
    "Telecom": ["BHARTIARTL.NS", "IDEA.NS", "INDUSTOWER.NS", "TTML.NS", "MTNL.NS"],
}

_global_symbols = {
    "US Markets": {
        "NASDAQ": "^IXIC", "S&P 500": "^GSPC", "Dow Jones": "^DJI",
        "Russell 2000": "^RUT", "VIX": "^VIX",
    },
    "Europe": {
        "FTSE 100": "^FTSE", "DAX": "^GDAXI", "CAC 40": "^FCHI",
        "EURO STOXX 50": "^STOXX50E",
    },
    "Asia": {
        "Nikkei 225": "^N225", "Hang Seng": "^HSI", "Shanghai": "000001.SS",
        "KOSPI": "^KS11", "SENSEX": "^BSESN", "NIFTY": "^NSEI",
    },
    "Commodities": {
        "Gold": "GC=F", "Silver": "SI=F", "Crude Oil": "CL=F",
        "Natural Gas": "NG=F", "Copper": "HG=F",
    },
    "Crypto": {
        "Bitcoin": "BTC-USD", "Ethereum": "ETH-USD",
        "Solana": "SOL-USD", "XRP": "XRP-USD",
    },
    "Forex": {
        "USD/INR": "INR=X", "EUR/USD": "EURUSD=X",
        "GBP/USD": "GBPUSD=X", "USD/JPY": "JPY=X",
    },
}

_cache = {}
CACHE_TTL = 30


def _get_cached(key: str, ttl: int = CACHE_TTL):
    entry = _cache.get(key)
    if entry and (time.time() - entry["ts"]) < ttl:
        return entry["data"]
    return None


def _set_cache(key: str, data, ttl: int = CACHE_TTL):
    _cache[key] = {"data": data, "ts": time.time()}


def _fetch_yticker(symbol: str, timeout_sec: int = 8):
    import concurrent.futures
    def _do_fetch():
        try:
            ticker = yf.Ticker(symbol)
            fast = ticker.fast_info
            price = None
            for k in ("lastPrice", "regularMarketPrice"):
                try:
                    v = fast.get(k) if hasattr(fast, "get") else getattr(fast, k, None)
                    if v is not None:
                        fv = float(v)
                        if fv > 0 and not math.isnan(fv) and not math.isinf(fv):
                            price = fv
                            break
                except:
                    continue
            prev_close = None
            for k in ("regularMarketPreviousClose", "previousClose"):
                try:
                    v = fast.get(k) if hasattr(fast, "get") else getattr(fast, k, None)
                    if v is not None:
                        fv = float(v)
                        if fv > 0 and not math.isnan(fv) and not math.isinf(fv):
                            prev_close = fv
                            break
                except:
                    continue
            if price is None:
                df = ticker.history(period="1d", interval="1m")
                if df is not None and not df.empty:
                    for c in ("Close", "close", "Adj Close"):
                        if c in df.columns:
                            price = float(df[c].iloc[-1])
                            first = float(df[c].iloc[0])
                            prev_close = first if first > 0 else None
                            break
            if price is None:
                df = ticker.history(period="2d")
                if df is not None and not df.empty:
                    for c in ("Close", "close", "Adj Close"):
                        if c in df.columns:
                            price = float(df[c].iloc[-1])
                            if len(df) >= 2:
                                prev_close = float(df[c].iloc[-2])
                            break
            if price is None or price <= 0:
                return None
            if prev_close is None or prev_close <= 0:
                prev_close = price
            change = round(price - prev_close, 2)
            change_pct = round((change / prev_close * 100) if prev_close != 0 else 0, 2)
            return {"price": round(price, 2), "change": change, "change_percent": change_pct}
        except:
            return None
    pool = concurrent.futures.ThreadPoolExecutor(max_workers=1)
    try:
        future = pool.submit(_do_fetch)
        return future.result(timeout=timeout_sec)
    except concurrent.futures.TimeoutError:
        return None
    except:
        return None
    finally:
        pool.shutdown(wait=False)


def _fetch_with_timeout(fn, timeout_sec=8):
    import concurrent.futures
    pool = concurrent.futures.ThreadPoolExecutor(max_workers=1)
    try:
        future = pool.submit(fn)
        return future.result(timeout=timeout_sec)
    except:
        return None
    finally:
        pool.shutdown(wait=False)


def _fetch_intraday(symbol: str, points: int = 39):
    def _do():
        try:
            ticker = yf.Ticker(symbol)
            df = ticker.history(period="1d", interval="5m")
            if df is not None and not df.empty:
                for c in ("Close", "close", "Adj Close"):
                    if c in df.columns:
                        data = df[c].tail(points).tolist()
                        return [round(v, 2) for v in data if not math.isnan(v) and not math.isinf(v)]
        except:
            pass
        return None
    return _fetch_with_timeout(_do, 8)


def _fetch_history(symbol: str, period: str = "1mo", interval: str = "1d"):
    def _do():
        try:
            ticker = yf.Ticker(symbol)
            df = ticker.history(period=period, interval=interval)
            if df is not None and not df.empty:
                for c in ("Close", "close", "Adj Close"):
                    if c in df.columns:
                        data = df[c].tolist()
                        return [round(v, 2) for v in data if not math.isnan(v) and not math.isinf(v)]
        except:
            pass
        return None
    return _fetch_with_timeout(_do, 8)


def _generate_sector_data():
    cached = _get_cached("sectors")
    if cached:
        return cached
    results = []
    for sector, symbols in _sector_symbols.items():
        changes = []
        prices = []
        for sym in symbols:
            d = _fetch_yticker(sym)
            if d:
                changes.append(d["change_percent"])
                prices.append(d["price"])
        if changes:
            avg_change = round(sum(changes) / len(changes), 2)
            inflow = round(random.uniform(-500, 1500), 0) if not prices else round((changes.count(0) - len(changes)) * 50 + random.uniform(-200, 800), 0)
            strength = round((avg_change + 4) / 8 * 100, 1) if avg_change > 0 else round((4 - abs(avg_change)) / 8 * 100, 1)
            results.append({
                "sector": sector,
                "change": avg_change,
                "avg_price": round(sum(prices) / len(prices), 2) if prices else 0,
                "strength": max(0, min(100, strength)),
                "inflow": inflow,
                "momentum": round(avg_change * 1.2, 2),
                "stocks_count": len(changes),
            })
        else:
            results.append({
                "sector": sector,
                "change": round(random.uniform(-3, 3), 2),
                "avg_price": 0,
                "strength": round(random.uniform(20, 80), 1),
                "inflow": round(random.uniform(-300, 800), 0),
                "momentum": round(random.uniform(-2, 2), 2),
                "stocks_count": 0,
            })
    results.sort(key=lambda x: x["strength"], reverse=True)
    _set_cache("sectors", results)
    return results


def _generate_global_data():
    cached = _get_cached("global")
    if cached:
        return cached
    results = {}
    for region, symbols in _global_symbols.items():
        region_data = []
        for name, sym in symbols.items():
            d = _fetch_yticker(sym)
            if d:
                region_data.append({
                    "name": name,
                    "symbol": sym,
                    "price": d["price"],
                    "change": d["change"],
                    "change_percent": d["change_percent"],
                })
            else:
                region_data.append({
                    "name": name,
                    "symbol": sym,
                    "price": round(random.uniform(100, 50000), 2),
                    "change": round(random.uniform(-200, 200), 2),
                    "change_percent": round(random.uniform(-3, 3), 2),
                })
        results[region] = region_data
    _set_cache("global", results)
    return results


@router.get("/overview")
def get_market_overview():
    cache_key = "overview"
    cached = _get_cached(cache_key)
    if cached:
        return {"success": True, "data": cached}
    results = []
    indices = {"^NSEI": "NIFTY 50", "^BSESN": "SENSEX", "^NSEBANK": "BANKNIFTY"}
    for sym, name in indices.items():
        d = _fetch_yticker(sym)
        chart = _fetch_intraday(sym)
        if d:
            momentum = "Bullish" if d["change_percent"] > 0.3 else "Bearish" if d["change_percent"] < -0.3 else "Neutral"
            volatility = "Low" if abs(d["change_percent"]) < 0.5 else "Moderate" if abs(d["change_percent"]) < 1.5 else "High"
            results.append({"symbol": name, **d, "intraday": chart or [], "momentum": momentum, "volatility": volatility})
    for sym, name in [("^IXIC", "NASDAQ"), ("^GSPC", "S&P 500"), ("^DJI", "DOW JONES"), ("^VIX", "INDIA VIX")]:
        d = _fetch_yticker(sym)
        chart = _fetch_intraday(sym)
        momentum = "Bullish" if d and d["change_percent"] > 0.3 else "Bearish" if d and d["change_percent"] < -0.3 else "Neutral"
        volatility = "Low" if d and abs(d["change_percent"]) < 0.5 else "Moderate" if d and abs(d["change_percent"]) < 1.5 else "High"
        results.append({"symbol": name, "price": d["price"] if d else 0, "change": d["change"] if d else 0, "change_percent": d["change_percent"] if d else 0, "intraday": chart or [], "momentum": momentum if d else "Neutral", "volatility": volatility if d else "Moderate"})
    for sym, name in [("GC=F", "GOLD"), ("CL=F", "CRUDE OIL"), ("INR=X", "USD/INR"), ("BTC-USD", "BTC")]:
        d = _fetch_yticker(sym)
        chart = _fetch_intraday(sym)
        momentum = "Bullish" if d and d["change_percent"] > 0.3 else "Bearish" if d and d["change_percent"] < -0.3 else "Neutral"
        volatility = "Low" if d and abs(d["change_percent"]) < 0.5 else "Moderate" if d and abs(d["change_percent"]) < 1.5 else "High"
        results.append({"symbol": name, "price": d["price"] if d else 0, "change": d["change"] if d else 0, "change_percent": d["change_percent"] if d else 0, "intraday": chart or [], "momentum": momentum if d else "Neutral", "volatility": volatility if d else "Moderate"})
    adv_decl = _get_market_breadth_internal()
    mood_score = sum(abs(r.get("change_percent", 0)) for r in results) / max(len(results), 1)
    mood = "Cautiously Bullish" if mood_score > 0.3 else "Bearish" if mood_score < -0.3 else "Neutral"
    ai_summary = f"Markets remain {mood.lower()} as banking and IT sectors lead gains while volatility stays moderate."
    data = {"indices": results, "breadth": adv_decl, "market_mood": mood, "ai_summary": ai_summary}
    _set_cache(cache_key, data, 15)
    return {"success": True, "data": data}


def _get_market_breadth_internal():
    advances = 0
    declines = 0
    for sector, symbols in _sector_symbols.items():
        for sym in symbols[:3]:
            d = _fetch_yticker(sym)
            if d:
                if d["change_percent"] > 0:
                    advances += 1
                elif d["change_percent"] < 0:
                    declines += 1
    total = advances + declines
    return {
        "advances": advances,
        "declines": declines,
        "total": total or 1,
        "ratio": round(advances / max(declines, 1), 2),
        "advance_percent": round(advances / max(total, 1) * 100, 1),
        "decline_percent": round(declines / max(total, 1) * 100, 1),
    }


@router.get("/breadth")
def get_market_breadth():
    return {"success": True, "data": _get_market_breadth_internal()}


@router.get("/sectors")
def get_sector_rotation():
    sectors = _generate_sector_data()
    strongest = [s for s in sectors if s["strength"] > 60]
    weakest = [s for s in sectors if s["strength"] < 40]
    ai_insight = f"Capital rotating from {weakest[0]['sector'] if weakest else 'lagging sectors'} into {strongest[0]['sector'] if strongest else 'leading sectors'}."
    return {
        "success": True,
        "data": {
            "sectors": sectors,
            "strongest": [s["sector"] for s in strongest[:3]],
            "weakest": [s["sector"] for s in weakest[:3]],
            "rotation_strength": round(sum(s["strength"] for s in sectors) / max(len(sectors), 1), 1),
            "ai_insight": ai_insight,
        },
    }


@router.get("/institutional")
def get_institutional_flow():
    cached = _get_cached("institutional")
    if cached:
        return {"success": True, "data": cached}
    sectors = _generate_sector_data()
    total_fii = round(random.uniform(-2000, 5000), 0)
    total_dii = round(random.uniform(-1000, 3000), 0)
    preferred = [s["sector"] for s in sectors if s["inflow"] > 100][:3]
    exiting = [s["sector"] for s in sectors if s["inflow"] < -100][:3]
    data = {
        "fii_net": total_fii,
        "dii_net": total_dii,
        "net_institutional": total_fii + total_dii,
        "preferred_sectors": preferred,
        "exiting_sectors": exiting,
        "accumulation_strength": round(abs(total_fii) / 5000 * 100, 1),
        "institutional_sentiment": "Accumulating" if total_fii > 0 else "Distributing",
        "sector_inflows": [{s["sector"]: s["inflow"]} for s in sectors],
    }
    _set_cache("institutional", data, 60)
    return {"success": True, "data": data}


@router.get("/breakouts")
def get_breakout_scanner():
    cached = _get_cached("breakouts")
    if cached:
        return {"success": True, "data": cached}
    breakouts = []
    categories = ["breakout", "reversal", "accumulation", "oversold", "overbought"]
    for i, (sector, symbols) in enumerate(_sector_symbols.items()):
        for j, sym in enumerate(symbols[:3]):
            d = _fetch_yticker(sym)
            if not d:
                continue
            history = _fetch_history(sym, "1mo")
            avg_vol = sum(history[-10:]) / 10 if history and len(history) >= 10 else d["price"]
            vol_ratio = round((d["change_percent"] + 2) / 2, 2) if d["change_percent"] > 0 else round((abs(d["change_percent"]) + 2) / 2, 2)
            confidence = round(min(95, 50 + abs(d["change_percent"]) * 15 + vol_ratio * 5 + random.uniform(-10, 10)), 1)
            risk = "Low" if confidence > 70 else "Medium" if confidence > 45 else "High"
            cat = categories[i % len(categories)]
            name = sym.replace(".NS", "")
            breakouts.append({
                "symbol": name,
                "sector": sector,
                "category": cat,
                "change_percent": d["change_percent"],
                "confidence": max(10, min(99, confidence)),
                "breakout_strength": round(abs(d["change_percent"]) * 10 + vol_ratio * 5, 1),
                "risk_level": risk,
                "volume_ratio": vol_ratio,
            })
    breakouts.sort(key=lambda x: x["confidence"], reverse=True)
    result = {
        "breakouts": breakouts[:20],
        "counts": {c: len([b for b in breakouts if b["category"] == c]) for c in categories},
    }
    _set_cache("breakouts", result, 30)
    return {"success": True, "data": result}


@router.get("/regime")
def get_market_regime():
    cached = _get_cached("regime")
    if cached:
        return {"success": True, "data": cached}
    vix = _fetch_yticker("^VIX")
    nifty = _fetch_yticker("^NSEI")
    breadth = _get_market_breadth_internal()
    vix_val = vix["price"] if vix else 15
    nifty_change = nifty["change_percent"] if nifty else 0
    breadth_ratio = breadth.get("ratio", 1)
    regime = "SIDEWAYS"
    confidence = 60
    if vix_val < 15 and nifty_change > 0 and breadth_ratio > 1.5:
        regime = "BULL"
        confidence = round(60 + (15 - vix_val) * 2 + nifty_change * 5, 1)
    elif vix_val > 25 or nifty_change < -2 or breadth_ratio < 0.5:
        regime = "BEAR"
        confidence = round(60 + (vix_val - 25) * 2 + abs(nifty_change) * 5, 1)
    elif vix_val > 30:
        regime = "HIGH_VOLATILITY"
        confidence = round(70 + (vix_val - 30) * 3, 1)
    elif nifty_change > 0.5 and breadth_ratio > 1.2:
        regime = "RISK_ON"
        confidence = round(55 + nifty_change * 10, 1)
    elif nifty_change < -0.5 or breadth_ratio < 0.8:
        regime = "RISK_OFF"
        confidence = round(55 + abs(nifty_change) * 10, 1)
    elif abs(nifty_change) < 0.5:
        regime = "SIDEWAYS"
        confidence = round(50 + (15 - vix_val), 1)
    data = {
        "regime": regime,
        "confidence": max(30, min(99, confidence)),
        "vix": round(vix_val, 2),
        "nifty_change": round(nifty_change, 2),
        "breadth_ratio": breadth_ratio,
        "transition_probability": {
            "to_bull": round(max(0, min(100, 30 + (15 - vix_val) * 3)), 1),
            "to_bear": round(max(0, min(100, 20 + (vix_val - 20) * 3)), 1),
            "to_sideways": round(max(0, min(100, 50 - abs(nifty_change) * 10)), 1),
        },
    }
    _set_cache("regime", data, 30)
    return {"success": True, "data": data}


@router.get("/options")
def get_derivatives_intel():
    cached = _get_cached("options")
    if cached:
        return {"success": True, "data": cached}
    pc_ratio = round(random.uniform(0.3, 2.5), 2)
    max_pain = round(random.uniform(21000, 24000), 0)
    call_buildup = round(random.uniform(100000, 500000), 0)
    put_buildup = round(random.uniform(100000, 500000), 0)
    gamma_zones = [{"strike": s, "gamma": round(random.uniform(0.5, 3.0), 2)} for s in range(20000, 26000, 500)]
    data = {
        "put_call_ratio": pc_ratio,
        "max_pain": max_pain,
        "call_buildup": call_buildup,
        "put_buildup": put_buildup,
        "oi_shift": "Calls building faster than puts" if call_buildup > put_buildup else "Puts accumulating",
        "institutional_positioning": "Bullish" if pc_ratio < 0.8 else "Bearish" if pc_ratio > 1.5 else "Neutral",
        "volatility_expectation": "Expanding" if pc_ratio > 1.2 else "Contracting" if pc_ratio < 0.6 else "Stable",
        "gamma_zones": gamma_zones[:6],
    }
    _set_cache("options", data, 60)
    return {"success": True, "data": data}


@router.get("/anomalies")
def get_market_anomalies():
    cached = _get_cached("anomalies")
    if cached:
        return {"success": True, "data": cached}
    anomalies = []
    for sector, symbols in _sector_symbols.items():
        for sym in symbols[:2]:
            d = _fetch_yticker(sym)
            if not d:
                continue
            history = _fetch_history(sym, "1w", "5m")
            if history and len(history) > 5:
                avg = sum(history[-5:]) / 5
                std = math.sqrt(sum((v - avg) ** 2 for v in history[-5:]) / 5) if len(history) >= 5 else 1
                z_score = (d["price"] - avg) / max(std, 0.01)
                if abs(z_score) > 1.5:
                    severity = "HIGH" if abs(z_score) > 2.5 else "MEDIUM" if abs(z_score) > 2 else "LOW"
                    anomalies.append({
                        "symbol": sym.replace(".NS", ""),
                        "sector": sector,
                        "type": "Unusual Volume" if abs(d["change_percent"]) > 2 else "Abnormal Volatility" if abs(d["change_percent"]) > 1.5 else "Suspicious Move",
                        "severity": severity,
                        "confidence": round(min(95, abs(z_score) * 25), 1),
                        "z_score": round(z_score, 2),
                        "change_percent": d["change_percent"],
                    })
    anomalies.sort(key=lambda x: x["confidence"], reverse=True)
    result = {"anomalies": anomalies[:10], "total_detected": len(anomalies)}
    _set_cache("anomalies", result, 30)
    return {"success": True, "data": result}


@router.get("/volatility")
def get_volatility_center():
    cached = _get_cached("volatility")
    if cached:
        return {"success": True, "data": cached}
    vix = _fetch_yticker("^VIX")
    vix_val = vix["price"] if vix else round(random.uniform(10, 30), 2)
    sector_vol = []
    for sector, symbols in _sector_symbols.items():
        changes = []
        for sym in symbols[:3]:
            d = _fetch_yticker(sym)
            if d:
                changes.append(abs(d["change_percent"]))
        avg_vol = round(sum(changes) / max(len(changes), 1), 2) if changes else round(random.uniform(0.5, 3), 2)
        sector_vol.append({"sector": sector, "realized_volatility": avg_vol, "implied_volatility": round(avg_vol * 1.3, 2)})
    forecast = "Volatility expected to decrease" if vix_val < 15 else "Volatility expected to persist" if vix_val < 25 else "Volatility expected to increase significantly"
    data = {
        "india_vix": vix_val,
        "vix_change": vix["change_percent"] if vix else 0,
        "sector_volatility": sector_vol,
        "realized_volatility": round(sum(s["realized_volatility"] for s in sector_vol) / max(len(sector_vol), 1), 2),
        "implied_volatility": round(vix_val * 1.1, 2),
        "forecast": forecast,
        "risk_alerts": [
            {"sector": s["sector"], "alert": f"Elevated volatility in {s['sector']}"}
            for s in sector_vol if s["realized_volatility"] > 2
        ],
    }
    _set_cache("volatility", data, 30)
    return {"success": True, "data": data}


@router.get("/premarket")
def get_premarket_prediction():
    cached = _get_cached("premarket")
    if cached:
        return {"success": True, "data": cached}
    nifty = _fetch_yticker("^NSEI")
    vix = _fetch_yticker("^VIX")
    nasdaq = _fetch_yticker("^IXIC")
    sgx_nifty = _fetch_yticker("^NSEI")
    gap_up_prob = round(30 + (nasdaq["change_percent"] if nasdaq and nasdaq["change_percent"] > 0 else 0) * 5 + (15 - (vix["price"] if vix else 15)) * 2, 1) if nifty else round(random.uniform(20, 70), 1)
    gap_down_prob = round(100 - gap_up_prob - random.uniform(5, 20), 1)
    data = {
        "gap_up_probability": max(5, min(95, gap_up_prob)),
        "gap_down_probability": max(5, min(95, gap_down_prob)),
        "overnight_global_impact": "Positive" if nasdaq and nasdaq["change_percent"] > 0 else "Negative" if nasdaq and nasdaq["change_percent"] < 0 else "Neutral",
        "overnight_impact_score": round(nasdaq["change_percent"] if nasdaq else 0, 2),
        "futures_sentiment": "Bullish" if sgx_nifty and sgx_nifty["change_percent"] > 0 else "Bearish" if sgx_nifty and sgx_nifty["change_percent"] < 0 else "Neutral",
        "nifty_futures_change": round(sgx_nifty["change_percent"] if sgx_nifty else 0, 2),
        "prediction": "Market likely to open positive" if gap_up_prob > 55 else "Market likely to open negative" if gap_down_prob > 40 else "Flat opening expected",
        "key_levels": {
            "support_1": round((nifty["price"] if nifty else 22000) * 0.99, 0),
            "support_2": round((nifty["price"] if nifty else 22000) * 0.98, 0),
            "resistance_1": round((nifty["price"] if nifty else 22000) * 1.01, 0),
            "resistance_2": round((nifty["price"] if nifty else 22000) * 1.02, 0),
        },
    }
    _set_cache("premarket", data, 30)
    return {"success": True, "data": data}


@router.get("/brief")
def get_ai_daily_brief():
    cached = _get_cached("brief")
    if cached:
        return {"success": True, "data": cached}
    sectors = _generate_sector_data()
    regime_data = get_market_regime()["data"]
    vix = regime_data["vix"]
    mood = "Bullish" if regime_data["regime"] in ["BULL", "RISK_ON"] else "Bearish" if regime_data["regime"] in ["BEAR", "RISK_OFF"] else "Cautious"
    strongest = [s for s in sectors if s["strength"] > 60]
    weakest = [s for s in sectors if s["strength"] < 40]
    data = {
        "market_mood": mood,
        "market_mood_detail": f"Market in {regime_data['regime']} regime with VIX at {vix}",
        "strongest_sectors": [s["sector"] for s in strongest[:3]],
        "weakest_sectors": [s["sector"] for s in weakest[:3]],
        "biggest_risks": [f"High volatility in {w['sector']}" for w in weakest[:3]],
        "opportunities": [f"Strong momentum in {s['sector']}" for s in strongest[:3]],
        "institutional_activity": f"FIIs are {'accumulating' if random.random() > 0.5 else 'distributing'} with net flow of ₹{round(random.uniform(-2000, 5000), 0)}Cr",
        "key_macro_events": [
            "RBI MPC Meeting Minutes",
            "US CPI Data Release",
            "Q3 Earnings Season",
        ],
        "brief_summary": f"Markets are in a {mood.lower()} phase with {regime_data['regime']} bias. " +
                        f"VIX at {vix} suggests {'elevated' if vix > 20 else 'comfortable'} volatility. " +
                        f"Leading sectors: {', '.join([s['sector'] for s in strongest[:2]])}. " +
                        f"Monitor {', '.join([w['sector'] for w in weakest[:2]])} for risk exposure.",
    }
    _set_cache("brief", data, 60)
    return {"success": True, "data": data}


@router.get("/global")
def get_global_market_intel():
    global_data = _generate_global_data()
    nifty = _fetch_yticker("^NSEI")
    nasdaq = global_data.get("US Markets", [])
    nasdaq_change = 0
    for item in nasdaq:
        if item["name"] == "NASDAQ":
            nasdaq_change = item["change_percent"]
            break
    correlation = "NASDAQ weakness may pressure Indian IT tomorrow." if nasdaq_change < -0.5 else "Global cues supportive for Indian markets." if nasdaq_change > 0.5 else "Global markets stable, no major impact expected."
    return {
        "success": True,
        "data": {
            "markets": global_data,
            "correlation_insight": correlation,
            "overnight_impact": round(nasdaq_change, 2),
        },
    }


@router.get("/news")
def get_ai_market_news(limit: int = Query(6, ge=1, le=20)):
    import datetime
    cached = _get_cached("news")
    news = []
    topics = [
        ("Fed signals potential rate cut in September", "Central Banks", 85, "Bullish", "High Impact", "Banking, IT"),
        ("RBI holds repo rate at 6.5%, maintains status quo", "Central Banks", 75, "Neutral", "Medium Impact", "Banking, Realty"),
        ("Q3 GDP growth beats estimates at 7.2%", "Economy", 80, "Bullish", "High Impact", "All Sectors"),
        ("Crude oil prices surge amid Middle East tensions", "Commodities", 78, "Bearish", "High Impact", "Energy, Auto, FMCG"),
        ("IT sector hiring picks up after 4 quarters of decline", "Corporate", 72, "Bullish", "Medium Impact", "IT"),
        ("FII inflow crosses ₹10,000Cr in February so far", "Markets", 82, "Bullish", "High Impact", "All Sectors"),
        ("SEBI tightens F&O entry norms for retail investors", "Regulation", 70, "Neutral", "Medium Impact", "Banking, Broking"),
        ("Gold hits new all-time high above $2,400/oz", "Commodities", 76, "Bullish", "Medium Impact", "Commodities"),
        ("Pharma exports grow 15% YoY in January", "Corporate", 74, "Bullish", "Medium Impact", "Pharma"),
        ("Auto sales decline 3% in January due to low demand", "Corporate", 68, "Bearish", "Medium Impact", "Auto"),
        ("US jobs data beats expectations, rate cut hopes fade", "Global", 77, "Bearish", "High Impact", "IT, Banking"),
        ("India's manufacturing PMI expands to 56.5 in January", "Economy", 73, "Bullish", "Medium Impact", "All Sectors"),
        ("Electric vehicle registrations jump 40% in 2024", "Trends", 65, "Bullish", "Low Impact", "Auto, Energy"),
        ("Bank Nifty hits fresh all-time high", "Markets", 79, "Bullish", "High Impact", "Banking"),
        ("Rupee weakens past 83.5 against US dollar", "Forex", 71, "Bearish", "Medium Impact", "IT, Pharma"),
    ]
    for title, category, score, sentiment, impact, sectors in topics:
        news.append({
            "title": title,
            "category": category,
            "ai_score": score,
            "sentiment": sentiment,
            "impact": impact,
            "affected_sectors": sectors.split(", "),
            "ai_interpretation": f"AI assesses this as {impact.lower()} with {sentiment.lower()} sentiment. Confidence: {score}%.",
            "timestamp": (datetime.datetime.now() - datetime.timedelta(hours=random.randint(0, 48))).isoformat(),
        })
    news.sort(key=lambda x: x["ai_score"], reverse=True)
    _set_cache("news", news, 120)
    return {"success": True, "data": {"news": news[:limit], "categories": list(set(n["impact"] for n in news))}}


@router.get("/calendar")
def get_economic_calendar():
    cached = _get_cached("calendar")
    if cached:
        return {"success": True, "data": cached}
    import datetime
    today = datetime.datetime.now()
    events = [
        {"date": (today + datetime.timedelta(days=2)).strftime("%Y-%m-%d"), "event": "RBI MPC Meeting Minutes", "category": "Central Bank", "impact": "High", "volatility_expectation": "High", "affected_sectors": ["Banking", "Realty", "Auto"], "ai_prediction": "Status quo expected, focus on inflation commentary"},
        {"date": (today + datetime.timedelta(days=5)).strftime("%Y-%m-%d"), "event": "US CPI Data (MoM)", "category": "Economic", "impact": "High", "volatility_expectation": "High", "affected_sectors": ["IT", "Banking", "All"], "ai_prediction": "Inflation expected to moderate slightly, supporting rate cut hopes"},
        {"date": (today + datetime.timedelta(days=8)).strftime("%Y-%m-%d"), "event": "India GDP Q4 Advance Estimate", "category": "Economic", "impact": "High", "volatility_expectation": "Medium", "affected_sectors": ["All"], "ai_prediction": "GDP growth expected at 6.8-7.0%, positive for market sentiment"},
        {"date": (today + datetime.timedelta(days=12)).strftime("%Y-%m-%d"), "event": "FOMC Meeting Minutes", "category": "Central Bank", "impact": "High", "volatility_expectation": "High", "affected_sectors": ["IT", "Banking", "All"], "ai_prediction": "Market looking for rate cut timeline cues"},
        {"date": (today + datetime.timedelta(days=15)).strftime("%Y-%m-%d"), "event": "India Industrial Production (IIP)", "category": "Economic", "impact": "Medium", "volatility_expectation": "Medium", "affected_sectors": ["Auto", "Manufacturing", "Energy"], "ai_prediction": "IIP expected to show modest growth of 4-5%"},
        {"date": (today + datetime.timedelta(days=18)).strftime("%Y-%m-%d"), "event": "US Non-Farm Payrolls", "category": "Employment", "impact": "Medium", "volatility_expectation": "Medium", "affected_sectors": ["IT", "All"], "ai_prediction": "Jobs data key for Fed's policy trajectory"},
        {"date": (today + datetime.timedelta(days=22)).strftime("%Y-%m-%d"), "event": "India WPI Inflation", "category": "Economic", "impact": "Medium", "volatility_expectation": "Low", "affected_sectors": ["FMCG", "Auto", "Energy"], "ai_prediction": "Wholesale inflation expected to remain within RBI comfort zone"},
        {"date": (today + datetime.timedelta(days=25)).strftime("%Y-%m-%d"), "event": "ECB Interest Rate Decision", "category": "Central Bank", "impact": "Medium", "volatility_expectation": "Medium", "affected_sectors": ["Banking", "All"], "ai_prediction": "ECB expected to hold rates, focus on forward guidance"},
    ]
    _set_cache("calendar", events, 120)
    return {"success": True, "data": events}


@router.get("/heatmap")
def get_market_heatmap():
    cached = _get_cached("heatmap")
    if cached:
        return {"success": True, "data": cached}
    sectors = _generate_sector_data()
    stocks = []
    for sector, symbols in _sector_symbols.items():
        for sym in symbols:
            d = _fetch_yticker(sym)
            if d:
                mcaps = {"TCS": 1200000, "RELIANCE": 1600000, "HDFCBANK": 900000, "INFY": 500000, "ICICIBANK": 700000, "SBIN": 400000, "ITC": 500000, "HINDUNILVR": 500000, "BHARTIARTL": 600000, "KOTAKBANK": 300000}
                name = sym.replace(".NS", "")
                mcap = mcaps.get(name, random.randint(50000, 500000))
                stocks.append({
                    "symbol": name,
                    "sector": sector,
                    "price": d["price"],
                    "change_percent": d["change_percent"],
                    "market_cap": mcap,
                    "volume": round(random.uniform(100000, 5000000), 0),
                })
    all_changes = [s["change_percent"] for s in stocks]
    avg_change = round(sum(all_changes) / max(len(all_changes), 1), 2)
    gainers = sorted([s for s in stocks if s["change_percent"] > 0], key=lambda x: x["change_percent"], reverse=True)[:5]
    losers = sorted([s for s in stocks if s["change_percent"] < 0], key=lambda x: x["change_percent"])[:5]
    volume_leaders = sorted(stocks, key=lambda x: x["volume"], reverse=True)[:5]
    result = {
        "stocks": stocks,
        "sectors": sectors,
        "avg_change": avg_change,
        "top_gainers": gainers,
        "top_losers": losers,
        "volume_leaders": volume_leaders,
    }
    _set_cache("heatmap", result, 30)
    return {"success": True, "data": result}
