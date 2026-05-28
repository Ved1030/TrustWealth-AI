import json
import math
import hashlib
from typing import Dict, List, Optional, Any
from datetime import datetime, timedelta

COMPANY_INFO: Dict[str, Dict[str, Any]] = {
    "RELIANCE": {"name": "Reliance Industries", "sector": "Energy", "exchange": "NSE", "mcap": "Large Cap"},
    "TCS": {"name": "Tata Consultancy Services", "sector": "Technology", "exchange": "NSE", "mcap": "Large Cap"},
    "INFY": {"name": "Infosys", "sector": "Technology", "exchange": "NSE", "mcap": "Large Cap"},
    "HDFCBANK": {"name": "HDFC Bank", "sector": "Banking", "exchange": "NSE", "mcap": "Large Cap"},
    "ICICIBANK": {"name": "ICICI Bank", "sector": "Banking", "exchange": "NSE", "mcap": "Large Cap"},
    "SBIN": {"name": "State Bank of India", "sector": "Banking", "exchange": "NSE", "mcap": "Large Cap"},
    "BHARTIARTL": {"name": "Bharti Airtel", "sector": "Telecom", "exchange": "NSE", "mcap": "Large Cap"},
    "ITC": {"name": "ITC Limited", "sector": "Consumer", "exchange": "NSE", "mcap": "Large Cap"},
    "LT": {"name": "Larsen & Toubro", "sector": "Infrastructure", "exchange": "NSE", "mcap": "Large Cap"},
    "AXISBANK": {"name": "Axis Bank", "sector": "Banking", "exchange": "NSE", "mcap": "Large Cap"},
    "KOTAKBANK": {"name": "Kotak Mahindra Bank", "sector": "Banking", "exchange": "NSE", "mcap": "Large Cap"},
    "MARUTI": {"name": "Maruti Suzuki", "sector": "Automotive", "exchange": "NSE", "mcap": "Large Cap"},
    "SUNPHARMA": {"name": "Sun Pharma", "sector": "Pharma", "exchange": "NSE", "mcap": "Large Cap"},
    "TITAN": {"name": "Titan Company", "sector": "Consumer", "exchange": "NSE", "mcap": "Large Cap"},
    "BAJFINANCE": {"name": "Bajaj Finance", "sector": "Financial Services", "exchange": "NSE", "mcap": "Large Cap"},
    "WIPRO": {"name": "Wipro", "sector": "Technology", "exchange": "NSE", "mcap": "Large Cap"},
    "ONGC": {"name": "ONGC", "sector": "Energy", "exchange": "NSE", "mcap": "Large Cap"},
    "NTPC": {"name": "NTPC", "sector": "Power", "exchange": "NSE", "mcap": "Large Cap"},
    "ADANIENT": {"name": "Adani Enterprises", "sector": "Infrastructure", "exchange": "NSE", "mcap": "Large Cap"},
    "ADANIPORTS": {"name": "Adani Ports", "sector": "Infrastructure", "exchange": "NSE", "mcap": "Large Cap"},
    "BAJAJFINSV": {"name": "Bajaj Finserv", "sector": "Financial Services", "exchange": "NSE", "mcap": "Large Cap"},
    "HINDUNILVR": {"name": "Hindustan Unilever", "sector": "Consumer", "exchange": "NSE", "mcap": "Large Cap"},
    "TATAMOTORS": {"name": "Tata Motors", "sector": "Automotive", "exchange": "NSE", "mcap": "Large Cap"},
    "TATASTEEL": {"name": "Tata Steel", "sector": "Metals", "exchange": "NSE", "mcap": "Large Cap"},
    "JSWSTEEL": {"name": "JSW Steel", "sector": "Metals", "exchange": "NSE", "mcap": "Large Cap"},
    "TECHM": {"name": "Tech Mahindra", "sector": "Technology", "exchange": "NSE", "mcap": "Large Cap"},
    "COALINDIA": {"name": "Coal India", "sector": "Energy", "exchange": "NSE", "mcap": "Large Cap"},
    "DIVISLAB": {"name": "Divi's Laboratories", "sector": "Pharma", "exchange": "NSE", "mcap": "Large Cap"},
    "DRREDDY": {"name": "Dr. Reddy's Labs", "sector": "Pharma", "exchange": "NSE", "mcap": "Large Cap"},
    "CIPLA": {"name": "Cipla", "sector": "Pharma", "exchange": "NSE", "mcap": "Large Cap"},
    "APOLLOHOSP": {"name": "Apollo Hospitals", "sector": "Healthcare", "exchange": "NSE", "mcap": "Large Cap"},
    "EICHERMOT": {"name": "Eicher Motors", "sector": "Automotive", "exchange": "NSE", "mcap": "Large Cap"},
    "HEROMOTOCO": {"name": "Hero Motocorp", "sector": "Automotive", "exchange": "NSE", "mcap": "Large Cap"},
    "M&M": {"name": "Mahindra & Mahindra", "sector": "Automotive", "exchange": "NSE", "mcap": "Large Cap"},
    "TATACONSUM": {"name": "Tata Consumer", "sector": "Consumer", "exchange": "NSE", "mcap": "Large Cap"},
    "SBILIFE": {"name": "SBI Life Insurance", "sector": "Insurance", "exchange": "NSE", "mcap": "Large Cap"},
    "HCLTECH": {"name": "HCL Technologies", "sector": "Technology", "exchange": "NSE", "mcap": "Large Cap"},
    "BRITANNIA": {"name": "Britannia", "sector": "Consumer", "exchange": "NSE", "mcap": "Large Cap"},
    "POWERGRID": {"name": "Power Grid Corporation", "sector": "Power", "exchange": "NSE", "mcap": "Large Cap"},
    "ASIANPAINT": {"name": "Asian Paints", "sector": "Consumer", "exchange": "NSE", "mcap": "Large Cap"},
    "AAPL": {"name": "Apple Inc.", "sector": "Technology", "exchange": "US", "mcap": "Mega Cap"},
    "MSFT": {"name": "Microsoft Corporation", "sector": "Technology", "exchange": "US", "mcap": "Mega Cap"},
    "GOOGL": {"name": "Alphabet Inc.", "sector": "Technology", "exchange": "US", "mcap": "Mega Cap"},
    "AMZN": {"name": "Amazon.com", "sector": "E-Commerce", "exchange": "US", "mcap": "Mega Cap"},
    "META": {"name": "Meta Platforms", "sector": "Technology", "exchange": "US", "mcap": "Mega Cap"},
    "TSLA": {"name": "Tesla Inc.", "sector": "Automotive", "exchange": "US", "mcap": "Mega Cap"},
    "NVDA": {"name": "NVIDIA Corporation", "sector": "Semiconductor", "exchange": "US", "mcap": "Mega Cap"},
    "NFLX": {"name": "Netflix Inc.", "sector": "Entertainment", "exchange": "US", "mcap": "Large Cap"},
}

RECOMMENDATION_TYPES = ["STRONG BUY", "BUY", "HOLD", "SELL"]
SIGNAL_POOL = [
    "Bullish Momentum", "Low Risk", "Positive Sentiment", "Breakout Detected",
    "Institutional Buying", "High Confidence", "Earnings Growth", "Volume Accumulation",
    "Technical Strength", "Sector Leadership", "Value Opportunity", "Dividend Growth",
    "Oversold Bounce", "Trend Reversal", "Momentum Acceleration",
]
HORIZONS = ["Intraday", "Swing", "Short Term", "Long Term"]
RISK_LEVELS = ["Low", "Medium", "High"]
REASONING_TEMPLATES = {
    "STRONG BUY": [
        "AI detected strong bullish momentum supported by improving earnings quality, positive institutional accumulation, and low downside volatility. Multiple technical indicators confirm an upward trend with above-average volume.",
        "Exceptional fundamentals with consistent revenue growth, expanding margins, and robust cash flow generation. Technical setup shows a clear breakout pattern with strong institutional support.",
        "Leading market position with durable competitive advantages. Recent earnings beat estimates across all segments. AI sentiment analysis indicates positive analyst revisions and strong retail confidence.",
    ],
    "BUY": [
        "Positive earnings momentum with improving operational efficiency. Technical analysis shows healthy consolidation with potential upside breakout. Sector tailwinds support near-term growth.",
        "Strong基本面 with attractive valuation relative to peers. Institutional interest increasing as evidenced by rising delivery volumes. AI projects continued momentum in coming quarters.",
        "Favorable risk-reward profile at current levels. Earnings growth trajectory remains intact with margin expansion expected. Technical indicators aligning for a potential move higher.",
    ],
    "HOLD": [
        "Mixed signals across technical and fundamental indicators. While the long-term story remains intact, near-term headwinds suggest waiting for a better entry point.",
        "Valuation appears fair with limited upside in the near term. Awaiting clearer catalysts before upgrading. AI confidence is neutral with balanced risk factors.",
        "Stock trading in a range with no clear directional bias. Monitor for earnings acceleration or technical breakout confirmation before taking action.",
    ],
    "SELL": [
        "AI detected deteriorating fundamentals with declining margins and slowing revenue growth. Technical breakdown below key support levels with increasing selling pressure.",
        "Multiple red flags including insider selling, earnings downgrades, and negative sentiment momentum. Risk-reward unfavorable with more downside potential.",
        "Weak technical structure with lower highs and lower lows. Institutional distribution evident in delivery data. Avoid until a clear reversal pattern emerges.",
    ],
}

BASE_PRICES: Dict[str, float] = {
    "RELIANCE": 2850, "TCS": 3850, "INFY": 1670, "HDFCBANK": 1680,
    "ICICIBANK": 1120, "SBIN": 780, "BHARTIARTL": 1280, "ITC": 425,
    "LT": 3650, "AXISBANK": 1140, "KOTAKBANK": 1780, "MARUTI": 11600,
    "SUNPHARMA": 1590, "TITAN": 3450, "BAJFINANCE": 7450, "WIPRO": 480,
    "ONGC": 260, "NTPC": 345, "ADANIENT": 2900, "ADANIPORTS": 1250,
    "BAJAJFINSV": 1650, "HINDUNILVR": 2650, "TATAMOTORS": 980, "TATASTEEL": 165,
    "JSWSTEEL": 850, "TECHM": 1320, "COALINDIA": 460, "DIVISLAB": 3950,
    "DRREDDY": 5420, "CIPLA": 1520, "APOLLOHOSP": 6250, "EICHERMOT": 4350,
    "HEROMOTOCO": 4800, "M&M": 2620, "TATACONSUM": 1180, "SBILIFE": 1580,
    "HCLTECH": 1480, "BRITANNIA": 5300, "POWERGRID": 310, "ASIANPAINT": 3320,
    "AAPL": 225, "MSFT": 425, "GOOGL": 178, "AMZN": 198, "META": 545,
    "TSLA": 285, "NVDA": 950, "NFLX": 695,
}


def _hash_seed(symbol: str, salt: str = "") -> float:
    h = hashlib.md5((symbol + salt).encode()).hexdigest()
    return int(h[:8], 16) / 0xFFFFFFFF


def _pick(values: List[str], seed: float) -> str:
    idx = int(seed * len(values)) % len(values)
    return values[idx]


def _clamp(val: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, val))


def _rand_range(seed: float, lo: float, hi: float) -> float:
    return lo + seed * (hi - lo)


def _generate_recommendation(symbol: str, seed: float) -> str:
    rec_seed = _hash_seed(symbol, "rec")
    if rec_seed > 0.8:
        return "STRONG BUY"
    elif rec_seed > 0.45:
        return "BUY"
    elif rec_seed > 0.2:
        return "HOLD"
    else:
        return "SELL"


def _generate_signals(symbol: str, recommendation: str, seed: float) -> List[str]:
    count = int(_rand_range(seed, 3, 6))
    positive = ["Bullish Momentum", "Low Risk", "Positive Sentiment", "Breakout Detected",
                "Institutional Buying", "High Confidence", "Earnings Growth", "Volume Accumulation",
                "Technical Strength", "Sector Leadership"]
    negative = ["Earnings Concern", "Technical Weakness", "Sector Headwind", "Distribution Day"]
    pool = positive if recommendation in ("STRONG BUY", "BUY") else (
        positive + negative if recommendation == "HOLD" else negative)
    signals = []
    for i in range(count):
        s = _pick(pool, _hash_seed(symbol, f"sig{i}"))
        if s not in signals:
            signals.append(s)
    return signals[:5]


def _generate_history(symbol: str) -> List[Dict]:
    history = []
    for i in range(6):
        d = (datetime.now() - timedelta(days=i * 15)).isoformat()[:10]
        s = _hash_seed(symbol, f"hist{i}")
        rec = "STRONG BUY" if s > 0.85 else ("BUY" if s > 0.5 else ("HOLD" if s > 0.25 else "SELL"))
        history.append({"date": d, "recommendation": rec})
    history.reverse()
    return history


def get_recommendations(filters: Optional[Dict] = None) -> List[Dict]:
    results = []
    for symbol, info in COMPANY_INFO.items():
        seed = _hash_seed(symbol, "base")
        rec = _generate_recommendation(symbol, seed)
        conf_seed = _hash_seed(symbol, "conf")
        confidence = int(_rand_range(conf_seed, 55 if rec in ("STRONG BUY", "BUY") else 40, 98))
        if rec == "HOLD":
            confidence = int(_rand_range(conf_seed, 45, 80))
        elif rec == "SELL":
            confidence = int(_rand_range(conf_seed, 60, 95))

        price = BASE_PRICES.get(symbol, 500)
        price_change_pct = (_rand_range(_hash_seed(symbol, "pc"), -5, 7) if rec in ("STRONG BUY", "BUY")
                            else _rand_range(_hash_seed(symbol, "pc"), -3, 3))
        price_change = price * price_change_pct / 100
        upside_seed = _hash_seed(symbol, "up")
        upside = _rand_range(upside_seed, 5, 32) if rec in ("STRONG BUY", "BUY") else (
            _rand_range(upside_seed, -5, 12) if rec == "HOLD" else _rand_range(upside_seed, -20, -5))
        downside = _rand_range(_hash_seed(symbol, "down"), 5, 25) if rec in ("STRONG BUY", "BUY") else (
            _rand_range(_hash_seed(symbol, "down"), 10, 30))

        risk = "Low" if confidence > 80 else ("Medium" if confidence > 55 else "High")
        horizon = _pick(HORIZONS, _hash_seed(symbol, "hor"))
        sentiment = "Bullish" if rec in ("STRONG BUY", "BUY") else ("Neutral" if rec == "HOLD" else "Bearish")

        reasoning_seed = _hash_seed(symbol, "reason")
        reason_idx = int(reasoning_seed * len(REASONING_TEMPLATES[rec])) % len(REASONING_TEMPLATES[rec])
        reasoning = REASONING_TEMPLATES[rec][reason_idx]

        signals = _generate_signals(symbol, rec, seed)
        history = _generate_history(symbol)
        ai_score = int(_clamp(confidence * 0.7 + seed * 30, 0, 100))
        target = round(price * (1 + upside / 100), 2)

        item = {
            "symbol": symbol,
            "company_name": info["name"],
            "sector": info["sector"],
            "exchange": info["exchange"],
            "market_cap": info["mcap"],
            "recommendation": rec,
            "confidence": confidence,
            "ai_score": ai_score,
            "current_price": round(price, 2),
            "price_change": round(price_change, 2),
            "price_change_percent": round(price_change_pct, 2),
            "target_price": target,
            "upside_potential": round(upside, 1),
            "downside_risk": round(downside, 1),
            "risk_level": risk,
            "time_horizon": horizon,
            "sentiment": sentiment,
            "ai_reasoning": reasoning,
            "signals": signals,
            "recommendation_history": history,
        }

        if filters:
            if "recommendation" in filters and filters["recommendation"]:
                if rec != filters["recommendation"]:
                    continue
            if "sector" in filters and filters["sector"]:
                if info["sector"] != filters["sector"]:
                    continue
            if "risk_level" in filters and filters["risk_level"]:
                if risk != filters["risk_level"]:
                    continue
            if "exchange" in filters and filters["exchange"]:
                if info["exchange"] != filters["exchange"]:
                    continue

        results.append(item)

    sort_by = (filters or {}).get("sort_by", "confidence")
    sort_order = (filters or {}).get("sort_order", "desc")
    reverse = sort_order == "desc"
    if sort_by == "upside":
        results.sort(key=lambda x: x["upside_potential"], reverse=reverse)
    elif sort_by == "risk":
        risk_map = {"Low": 0, "Medium": 1, "High": 2}
        results.sort(key=lambda x: risk_map.get(x["risk_level"], 1), reverse=reverse)
    elif sort_by == "ai_score":
        results.sort(key=lambda x: x["ai_score"], reverse=reverse)
    else:
        results.sort(key=lambda x: x["confidence"], reverse=reverse)

    return results


def get_top_picks(limit: int = 6) -> List[Dict]:
    all_recs = get_recommendations()
    strong_buys = [r for r in all_recs if r["recommendation"] == "STRONG BUY"]
    buys = [r for r in all_recs if r["recommendation"] == "BUY"]
    top = sorted(strong_buys + buys, key=lambda x: x["confidence"] * 0.6 + x["ai_score"] * 0.4, reverse=True)
    return top[:limit]


def _ensure_min(items: List[Dict], pool: List[Dict], min_count: int = 4) -> List[Dict]:
    if len(items) >= min_count:
        return items[:min_count]
    needed = min_count - len(items)
    existing = {r["symbol"] for r in items}
    fallback = [r for r in pool if r["symbol"] not in existing]
    return items + fallback[:needed]


def get_conviction_picks() -> Dict[str, List[Dict]]:
    all_recs = get_recommendations()

    high_conviction = [r for r in all_recs if r["recommendation"] == "STRONG BUY" and r["confidence"] >= 85]
    high_conviction = sorted(high_conviction, key=lambda x: x["confidence"], reverse=True)
    high_source = sorted([r for r in all_recs if r["recommendation"] == "STRONG BUY"], key=lambda x: x["confidence"], reverse=True)
    high_conviction = _ensure_min(high_conviction, high_source)

    safe_picks = [r for r in all_recs if r["risk_level"] == "Low" and r["recommendation"] in ("BUY", "STRONG BUY")]
    safe_picks = sorted(safe_picks, key=lambda x: x["downside_risk"])
    safe_source = sorted([r for r in all_recs if r["recommendation"] in ("BUY", "STRONG BUY")], key=lambda x: x["downside_risk"])
    safe_picks = _ensure_min(safe_picks, safe_source)

    aggressive = [r for r in all_recs if r["recommendation"] in ("STRONG BUY", "BUY") and r["risk_level"] == "High" and r["upside_potential"] > 15]
    aggressive = sorted(aggressive, key=lambda x: x["upside_potential"], reverse=True)
    agg_source = sorted([r for r in all_recs if r["recommendation"] in ("STRONG BUY", "BUY")], key=lambda x: x["upside_potential"], reverse=True)
    aggressive = _ensure_min(aggressive, agg_source)

    swing = [r for r in all_recs if r["time_horizon"] in ("Intraday", "Swing") and r["recommendation"] in ("STRONG BUY", "BUY")]
    swing = sorted(swing, key=lambda x: x["confidence"], reverse=True)
    swing_source = sorted(all_recs, key=lambda x: x["confidence"], reverse=True)
    swing = _ensure_min(swing, swing_source)

    return {
        "high_conviction": high_conviction[:5],
        "safe_picks": safe_picks[:5],
        "aggressive_growth": aggressive[:5],
        "swing_trades": swing[:5],
    }


def compare_symbols(symbol_a: str, symbol_b: str) -> Dict:
    all_recs = {r["symbol"]: r for r in get_recommendations()}
    a = all_recs.get(symbol_a)
    b = all_recs.get(symbol_b)
    if not a or not b:
        missing = symbol_a if not a else symbol_b
        return {"success": False, "message": f"{missing} not found"}
    return {
        "success": True,
        "symbol_a": a,
        "symbol_b": b,
    }


def get_themes() -> List[Dict]:
    all_recs = get_recommendations()
    themes = [
        {
            "id": "ai-boom",
            "name": "AI Boom Stocks",
            "description": "Companies leading the AI revolution with strong technology moats and accelerating adoption.",
            "symbols": ["NVDA", "MSFT", "GOOGL", "META", "AAPL"],
            "stocks": [r for r in all_recs if r["symbol"] in ("NVDA", "MSFT", "GOOGL", "META", "AAPL")],
        },
        {
            "id": "ev-growth",
            "name": "EV Growth",
            "description": "Electric vehicle and clean energy stocks benefiting from the global transition to sustainable mobility.",
            "symbols": ["TSLA", "TATAMOTORS", "RELIANCE", "M&M"],
            "stocks": [r for r in all_recs if r["symbol"] in ("TSLA", "TATAMOTORS", "RELIANCE", "M&M")],
        },
        {
            "id": "banking-recovery",
            "name": "Banking Recovery",
            "description": "Financial institutions poised to benefit from credit growth, margin expansion, and economic recovery.",
            "symbols": ["HDFCBANK", "ICICIBANK", "SBIN", "AXISBANK", "KOTAKBANK"],
            "stocks": [r for r in all_recs if r["symbol"] in ("HDFCBANK", "ICICIBANK", "SBIN", "AXISBANK", "KOTAKBANK")],
        },
        {
            "id": "pharma-momentum",
            "name": "Pharma Momentum",
            "description": "Pharmaceutical companies with strong R&D pipelines, USFDA approvals, and export growth.",
            "symbols": ["SUNPHARMA", "DIVISLAB", "DRREDDY", "CIPLA", "APOLLOHOSP"],
            "stocks": [r for r in all_recs if r["symbol"] in ("SUNPHARMA", "DIVISLAB", "DRREDDY", "CIPLA", "APOLLOHOSP")],
        },
        {
            "id": "dividend-picks",
            "name": "Dividend Picks",
            "description": "High-dividend-yield stocks with consistent payout history and strong free cash flow generation.",
            "symbols": ["ITC", "COALINDIA", "ONGC", "POWERGRID", "NTPC"],
            "stocks": [r for r in all_recs if r["symbol"] in ("ITC", "COALINDIA", "ONGC", "POWERGRID", "NTPC")],
        },
        {
            "id": "breakout-opportunities",
            "name": "Breakout Opportunities",
            "description": "Technical breakout candidates showing strong momentum, volume expansion, and chart pattern breakouts.",
            "symbols": ["TATASTEEL", "JSWSTEEL", "WIPRO", "TECHM", "HEROMOTOCO"],
            "stocks": [r for r in all_recs if r["symbol"] in ("TATASTEEL", "JSWSTEEL", "WIPRO", "TECHM", "HEROMOTOCO")],
        },
    ]
    return themes


def get_accuracy() -> Dict:
    seed = _hash_seed("accuracy", "global")
    total_calls = 237 + int(_rand_range(seed, 0, 50))
    successful = int(total_calls * _rand_range(seed, 0.72, 0.84))
    accuracy = round(successful / total_calls * 100, 1)
    avg_return = round(_rand_range(_hash_seed("avgreturn", "sr"), 8.5, 16.2), 1)
    acc_30d = round(accuracy * _rand_range(_hash_seed("acc30d", "a"), 0.92, 1.08), 1)
    acc_90d = round(accuracy * _rand_range(_hash_seed("acc90d", "b"), 0.88, 1.05), 1)
    trend = "improving" if acc_30d > accuracy else ("declining" if acc_30d < accuracy * 0.95 else "stable")
    return {
        "accuracy": accuracy,
        "successful_predictions": successful,
        "total_calls": total_calls,
        "failed_calls": total_calls - successful,
        "average_return": avg_return,
        "accuracy_30d": min(99, max(1, acc_30d)),
        "accuracy_90d": min(99, max(1, acc_90d)),
        "trend": trend,
        "strongest_category": _pick(["Strong Buy", "Buy", "Hold", "Sell"], _hash_seed("strongcat", "c")),
        "best_performing_sector": _pick(["Technology", "Banking", "Pharma", "Consumer", "Energy"], _hash_seed("bestsector", "x")),
        "worst_performing_sector": _pick(["Metals", "Automotive", "Telecom", "Power"], _hash_seed("worstsector", "y")),
    }
