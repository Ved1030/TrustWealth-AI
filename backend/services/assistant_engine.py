import json
import logging
import re
from typing import Dict, List, Optional, Any
from time import time
from datetime import datetime

import yfinance as yf
import numpy as np
import pandas as pd

from backend.services.intent_classifier import (
    classify_intent, extract_entities, INTENTS
)

logger = logging.getLogger("AssistantEngine")

SYMBOL_MAP = {
    "reliance": "RELIANCE.NS", "ril": "RELIANCE.NS", "reliance industries": "RELIANCE.NS",
    "tcs": "TCS.NS", "tata consultancy": "TCS.NS", "tata consultancy services": "TCS.NS",
    "infosys": "INFY.NS", "infy": "INFY.NS",
    "hdfc bank": "HDFCBANK.NS", "hdfcbank": "HDFCBANK.NS",
    "hdfc life": "HDFCLIFE.NS", "hd fclife": "HDFCLIFE.NS", "hdfclife": "HDFCLIFE.NS",
    "icici bank": "ICICIBANK.NS", "icicibank": "ICICIBANK.NS",
    "sbi": "SBIN.NS", "state bank": "SBIN.NS", "state bank of india": "SBIN.NS",
    "itc": "ITC.NS",
    "hindustan unilever": "HINDUNILVR.NS", "hul": "HINDUNILVR.NS", "hindunilvr": "HINDUNILVR.NS",
    "tata motors": "TATAMOTORS.NS", "tatamotors": "TATAMOTORS.NS",
    "maruti": "MARUTI.NS", "maruti suzuki": "MARUTI.NS",
    "sun pharma": "SUNPHARMA.NS", "sunpharma": "SUNPHARMA.NS",
    "bajaj finance": "BAJFINANCE.NS", "bajfinance": "BAJFINANCE.NS",
    "bharti airtel": "BHARTIARTL.NS", "airtel": "BHARTIARTL.NS", "bhartiartl": "BHARTIARTL.NS",
    "asian paints": "ASIANPAINT.NS", "asianpaint": "ASIANPAINT.NS",
    "tata steel": "TATASTEEL.NS", "tatasteel": "TATASTEEL.NS",
    "wipro": "WIPRO.NS",
    "tech mahindra": "TECHM.NS", "techm": "TECHM.NS",
    "power grid": "POWERGRID.NS", "powergrid": "POWERGRID.NS",
    "ntpc": "NTPC.NS",
    "kotak bank": "KOTAKBANK.NS", "kotakmahindra": "KOTAKBANK.NS", "kotakmahindra bank": "KOTAKBANK.NS",
    "axis bank": "AXISBANK.NS", "axisbank": "AXISBANK.NS",
    "nestle": "NESTLEIND.NS", "nestl\u00e9": "NESTLEIND.NS",
    "apple": "AAPL", "microsoft": "MSFT", "google": "GOOGL", "amazon": "AMZN",
    "meta": "META", "tesla": "TSLA", "nvidia": "NVDA",
}

RISK_FREE_RATE = 0.065

SYSTEM_PROMPT = """You are TrustWealth AI, an institutional-grade financial intelligence assistant focused on portfolio analysis, risk management, wealth planning, and market intelligence.

You provide:
- Data-driven analysis
- Concise professional insights
- Risk-aware recommendations
- Portfolio optimization guidance

Never introduce yourself unless asked. Never list capabilities unless asked. Never repeat generic phrases like "I can help you with..." unless the user explicitly asks for help.

When the user asks about a stock, provide analysis directly with key metrics.
When the user asks about a portfolio, analyze holdings, concentration, sector exposure, and risk.
When the user asks for a recommendation, give a clear recommendation with reasoning, risk level, and confidence.

Always maintain an institutional, professional tone. Be direct. Use data. Quantify risks. Never invent numbers."""


class ConversationMemory:
    def __init__(self, ttl: int = 3600):
        self.store: Dict[str, List[Dict]] = {}
        self.context: Dict[str, Dict] = {}
        self.last_access: Dict[str, float] = {}
        self.ttl = ttl

    def _cleanup(self):
        now = time()
        stale = [k for k, v in self.last_access.items() if now - v > self.ttl]
        for k in stale:
            self.store.pop(k, None)
            self.context.pop(k, None)
            self.last_access.pop(k, None)

    def get_history(self, session_id: str) -> List[Dict]:
        self._cleanup()
        return self.store.get(session_id, [])

    def get_context(self, session_id: str) -> Dict:
        self._cleanup()
        return self.context.get(session_id, {})

    def add_message(self, session_id: str, role: str, content: str):
        self._cleanup()
        if session_id not in self.store:
            self.store[session_id] = [{"role": "system", "content": SYSTEM_PROMPT}]
            self.context[session_id] = {}
        self.store[session_id].append({"role": role, "content": content})
        self.last_access[session_id] = time()
        if len(self.store[session_id]) > 30:
            self.store[session_id] = [self.store[session_id][0]] + self.store[session_id][-28:]

    def update_context(self, session_id: str, updates: Dict):
        if session_id not in self.context:
            self.context[session_id] = {}
        self.context[session_id].update(updates)
        self.context[session_id]["last_active"] = datetime.now().isoformat()

    def clear(self, session_id: str):
        self.store.pop(session_id, None)
        self.context.pop(session_id, None)
        self.last_access.pop(session_id, None)


memory = ConversationMemory()


def _resolve_symbol(text: str) -> Optional[str]:
    text = text.strip().upper()
    if text.endswith(".NS") or text.endswith(".BO"):
        return text
    if re.match(r"^[A-Z]{1,5}$", text):
        return text
    lowered = text.lower().strip()
    for alias, sym in SYMBOL_MAP.items():
        if alias == lowered or lowered.startswith(alias):
            return sym
    return None


def _resolve_symbol_from_context(message: str, context: dict) -> Optional[str]:
    entities = extract_entities(message, context)
    if entities["has_single_ticker"]:
        return entities["tickers"][0]
    if entities["last_ticker_from_context"]:
        return entities["last_ticker_from_context"]
    for name, sym in SYMBOL_MAP.items():
        if name in message.lower():
            return sym
    return None


def _get_portfolio(user_id: Optional[int] = None) -> List[Dict]:
    if not user_id:
        return []
    try:
        from database.db import db
        pf = db.fetch_all("SELECT id FROM portfolios WHERE user_id = ?", (user_id,))
        if not pf:
            return []
        rows = db.fetch_all(
            "SELECT symbol, quantity, avg_price, sector FROM portfolio_holdings WHERE portfolio_id = ?",
            (pf[0]["id"],)
        )
        return [
            {
                "symbol": r["symbol"],
                "quantity": float(r["quantity"] or 0),
                "avg_price": float(r["avg_price"] or 0),
                "sector": r["sector"] or "Unknown"
            }
            for r in rows
        ]
    except Exception as e:
        logger.warning(f"Portfolio fetch failed: {e}")
        return []


def tool_analyze_stock(symbol: str) -> Dict:
    try:
        resolved = _resolve_symbol(symbol) or symbol
        ticker = yf.Ticker(resolved)
        info = ticker.info or {}
        hist = ticker.history(period="1y")
        if hist.empty:
            return {"error": f"No data found for {symbol}", "symbol": symbol}

        price = info.get("currentPrice", info.get("regularMarketPrice", hist["Close"].iloc[-1]))
        prev_close = info.get("previousClose", hist["Close"].iloc[-2] if len(hist) > 1 else price)
        change = price - prev_close
        change_pct = (change / prev_close) * 100 if prev_close else 0

        returns = hist["Close"].pct_change(fill_method=None).dropna()
        volatility = float(returns.std() * np.sqrt(252) * 100)
        sharpe = float(
            (returns.mean() * 252 - RISK_FREE_RATE) / (returns.std() * np.sqrt(252))
        ) if returns.std() > 0 else 0
        max_dd = float(((hist["Close"] / hist["Close"].expanding().max()) - 1).min() * -100)
        var_95 = float(abs(np.percentile(returns, 5)) * 100)

        ma50 = hist["Close"].rolling(50).mean().iloc[-1] if len(hist) >= 50 else None
        ma200 = hist["Close"].rolling(200).mean().iloc[-1] if len(hist) >= 200 else None
        trend = "bullish" if ma50 and ma200 and ma50 > ma200 else "bearish" if ma50 and ma200 else "neutral"

        rsi_period = 14
        delta = hist["Close"].diff()
        gain = delta.where(delta > 0, 0).rolling(rsi_period).mean()
        loss = (-delta.where(delta < 0, 0)).rolling(rsi_period).mean()
        rs = gain / loss.replace(0, np.nan)
        rsi = 100 - (100 / (1 + rs))
        current_rsi = float(rsi.iloc[-1]) if not rsi.empty and not np.isnan(rsi.iloc[-1]) else 50

        macd_line = hist["Close"].ewm(span=12).mean() - hist["Close"].ewm(span=26).mean()
        macd_signal = macd_line.ewm(span=9).mean()
        macd_hist = float(macd_line.iloc[-1] - macd_signal.iloc[-1]) if not macd_line.empty else 0

        return {
            "symbol": resolved.replace(".NS", ""),
            "price": round(float(price), 2),
            "change": round(float(change), 2),
            "change_pct": round(float(change_pct), 2),
            "market_cap": info.get("marketCap", 0),
            "sector": info.get("sector", "Unknown"),
            "industry": info.get("industry", "Unknown"),
            "pe_ratio": info.get("trailingPE", info.get("forwardPE", None)),
            "pb_ratio": info.get("priceToBook", None),
            "dividend_yield": info.get("dividendYield", 0),
            "beta": info.get("beta", 1),
            "52w_high": info.get("fiftyTwoWeekHigh", 0),
            "52w_low": info.get("fiftyTwoWeekLow", 0),
            "volatility": round(volatility, 1),
            "sharpe_ratio": round(sharpe, 2),
            "max_drawdown": round(max_dd, 1),
            "var_95": round(var_95, 2),
            "ma50": round(float(ma50), 2) if ma50 else None,
            "ma200": round(float(ma200), 2) if ma200 else None,
            "trend": trend,
            "rsi": round(current_rsi, 1),
            "macd_histogram": round(macd_hist, 4),
            "volume": int(info.get("volume", 0)),
            "avg_volume": int(info.get("averageVolume", 0)),
            "revenue": info.get("totalRevenue", 0),
            "profit_margin": info.get("profitMargins", 0),
            "roe": info.get("returnOnEquity", 0),
            "debt_to_equity": info.get("debtToEquity", None),
            "current_price": float(price),
            "target_mean": info.get("targetMeanPrice", None),
            "target_high": info.get("targetHighPrice", None),
            "target_low": info.get("targetLowPrice", None),
            "recommendation": info.get("recommendationKey", None),
            "number_of_analysts": info.get("numberOfAnalystOpinions", None),
        }
    except Exception as e:
        logger.warning(f"analyze_stock({symbol}) failed: {e}")
        return {"error": str(e), "symbol": symbol}


def tool_analyze_portfolio(holdings: List[Dict]) -> Dict:
    if not holdings:
        return {"status": "empty", "message": "No portfolio found. Upload holdings to get started."}

    total_value = 0
    sectors = {}
    stocks_data = []

    for h in holdings:
        sym = h["symbol"]
        if not sym.endswith(".NS") and not sym.startswith("^"):
            sym = sym
        qty = h.get("quantity", 0)
        avg_price = h.get("avg_price", 0)
        try:
            ticker = yf.Ticker(sym)
            info = ticker.info or {}
            current_price = info.get("currentPrice", info.get("regularMarketPrice", avg_price))
        except Exception:
            current_price = avg_price

        value = qty * current_price
        cost = qty * avg_price
        pnl = value - cost
        pnl_pct = ((current_price - avg_price) / avg_price) * 100 if avg_price > 0 else 0
        sector = h.get("sector") or info.get("sector", "Unknown")

        total_value += value
        sectors[sector] = sectors.get(sector, 0) + value
        stocks_data.append({
            "symbol": h["symbol"],
            "quantity": qty,
            "avg_price": avg_price,
            "current_price": round(float(current_price), 2),
            "value": round(float(value), 2),
            "pnl": round(float(pnl), 2),
            "pnl_pct": round(float(pnl_pct), 1),
            "sector": sector,
            "weight": 0,
        })

    for s in stocks_data:
        s["weight"] = round((s["value"] / total_value) * 100, 1) if total_value > 0 else 0

    sector_pct = {
        k: round((v / total_value) * 100, 1)
        for k, v in sorted(sectors.items(), key=lambda x: -x[1])
    }
    top_holding = max(stocks_data, key=lambda x: x["weight"]) if stocks_data else None
    top_pnl = max(stocks_data, key=lambda x: abs(x["pnl"])) if stocks_data else None

    return {
        "total_value": round(total_value, 2),
        "total_pnl": round(sum(s["pnl"] for s in stocks_data), 2),
        "holdings_count": len(stocks_data),
        "sector_exposure": sector_pct,
        "holdings": stocks_data,
        "top_holding": top_holding,
        "best_performer": top_pnl,
        "concentration_hhi": round(
            sum((s["weight"] / 100) ** 2 for s in stocks_data) * 100, 1
        ) if stocks_data else 0,
    }


def tool_calculate_risk(holdings: List[Dict]) -> Dict:
    if not holdings:
        return {"status": "empty", "message": "No portfolio data for risk analysis."}
    try:
        from backend.services.risk_engine import RiskEngine
        engine = RiskEngine()
        result = engine.analyze(holdings)
        if result.get("status") != "ok":
            return {"status": "error", "message": result.get("message", "Risk analysis unavailable")}
        cc = result["command_center"]
        exposure = result["exposure"]
        return {
            "volatility": cc["volatility"],
            "beta": cc["beta"],
            "var_95": cc["var_95"]["historical"],
            "max_drawdown": cc["max_drawdown"],
            "sharpe_ratio": cc["sharpe_ratio"],
            "defensive_score": cc["defensive_score"],
            "risk_classification": cc["risk_classification"],
            "crash_7d": result["crash_probability"]["7d"],
            "crash_30d": result["crash_probability"]["30d"],
            "liquidity_score": result["liquidity"]["portfolio_liquidity"],
            "concentration_hhi": exposure["concentration"]["hhi"],
            "top_holding_pct": exposure["concentration"]["top_holding"],
            "sector_exposure": exposure["sector_exposure"],
            "stress_test": result["scenarios"],
            "weaknesses": [w["detail"] for w in result["weakness"]],
        }
    except Exception as e:
        logger.warning(f"calculate_risk failed: {e}")
        return {"status": "error", "message": str(e)}


def tool_compare_stocks(symbol_a: str, symbol_b: str) -> Dict:
    a = tool_analyze_stock(symbol_a)
    b = tool_analyze_stock(symbol_b)
    if "error" in a or "error" in b:
        return {"error": "One or both symbols not found", "a": a, "b": b}
    better_value = a if a["pe_ratio"] and b["pe_ratio"] and a["pe_ratio"] < b["pe_ratio"] else b
    better_risk = a if a["beta"] < b["beta"] else b
    return {
        "stock_a": a, "stock_b": b,
        "comparison": {
            "price_diff": round(a["price"] - b["price"], 2),
            "lower_pe": better_value["symbol"],
            "lower_beta": better_risk["symbol"],
            "higher_volatility": a["symbol"] if a["volatility"] > b["volatility"] else b["symbol"],
            "better_sharpe": a["symbol"] if a["sharpe_ratio"] > b["sharpe_ratio"] else b["symbol"],
        },
    }


def tool_simulate_crash(holdings: List[Dict]) -> Dict:
    if not holdings:
        return {"status": "empty", "message": "No portfolio to simulate."}
    impacts = {}
    total_loss = 0
    total_value = 0
    for h in holdings:
        qty = h.get("quantity", 0)
        price = h.get("avg_price", 0)
        value = qty * price
        total_value += value
        sector_lower = h.get("sector", "").lower()
        if "bank" in sector_lower or "financial" in sector_lower:
            loss_pct = 35
        elif "tech" in sector_lower:
            loss_pct = 25
        elif "energy" in sector_lower:
            loss_pct = 30
        elif "pharma" in sector_lower:
            loss_pct = 20
        elif "auto" in sector_lower:
            loss_pct = 28
        elif "fmcg" in sector_lower:
            loss_pct = 15
        else:
            loss_pct = 25
        loss = value * loss_pct / 100
        total_loss += loss
        impacts[h["symbol"]] = {
            "value": round(value, 2),
            "loss_pct": loss_pct,
            "loss": round(loss, 2),
            "sector": h.get("sector", "Unknown"),
        }
    return {
        "total_value": round(total_value, 2),
        "total_loss": round(total_loss, 2),
        "loss_pct": round((total_loss / max(1, total_value)) * 100, 1),
        "impacts": impacts,
        "severity": "critical" if total_loss > 1000000 else "high" if total_loss > 500000 else "moderate",
    }


def tool_get_market_sentiment() -> Dict:
    try:
        indices = ["^NSEI", "^BSESN", "^IXIC", "^GSPC"]
        data = yf.download(indices, period="1mo", interval="1d", progress=False, auto_adjust=True)
        if data.empty:
            return {"error": "Market data unavailable", "sentiment": "neutral"}
        if isinstance(data.columns, pd.MultiIndex):
            close = data["Close"]
        else:
            close = data
        sentiment = {}
        for col in close.columns:
            col_close = close[col].dropna()
            if len(col_close) < 5:
                continue
            ret = (col_close.iloc[-1] / col_close.iloc[-5] - 1) * 100
            vol = col_close.pct_change().std() * np.sqrt(252) * 100
            label = "bullish" if ret > 2 else "bearish" if ret < -2 else "neutral"
            name_map = {"^NSEI": "NIFTY 50", "^BSESN": "SENSEX", "^IXIC": "NASDAQ", "^GSPC": "S&P 500"}
            sentiment[name_map.get(col, col)] = {
                "change_pct": round(ret, 1),
                "volatility": round(vol, 1),
                "signal": label,
            }
        return {"sentiment": sentiment}
    except Exception as e:
        logger.warning(f"market_sentiment failed: {e}")
        return {"error": str(e)}


def tool_buy_sell_recommendation(stock_data: Dict) -> Dict:
    if "error" in stock_data:
        return stock_data

    score = 0
    reasons = []
    risk_flags = []
    conviction = "moderate"

    d = stock_data
    price = d["current_price"]

    ma50 = d.get("ma50")
    ma200 = d.get("ma200")
    rsi = d.get("rsi", 50)
    beta = d.get("beta", 1)
    volatility = d.get("volatility", 20)

    # Trend analysis
    if d["trend"] == "bullish":
        score += 20
        reasons.append("Bullish trend structure with MA50 above MA200")
    elif d["trend"] == "bearish":
        score -= 15
        reasons.append("Bearish trend structure — price below key moving averages")

    # RSI analysis
    if rsi < 30:
        score += 15
        reasons.append(f"RSI at {rsi} — deeply oversold, reversal potential")
    elif 30 <= rsi < 45:
        score += 8
        reasons.append(f"RSI at {rsi} — near oversold zone, watch for reversal")
    elif 45 <= rsi <= 60:
        score += 5
        reasons.append(f"RSI at {rsi} — neutral zone, no extreme readings")
    elif 60 < rsi <= 75:
        score -= 3
        reasons.append(f"RSI at {rsi} — approaching overbought")
    elif rsi > 75:
        score -= 10
        reasons.append(f"RSI at {rsi} — overbought zone, caution warranted")

    # Volume analysis
    vol_ratio = d["volume"] / max(d["avg_volume"], 1)
    if vol_ratio > 1.5 and d["change_pct"] > 0:
        score += 8
        reasons.append("Strong volume confirmation on up move")
    elif vol_ratio > 1.5 and d["change_pct"] < 0:
        score -= 5
        reasons.append("High volume on decline — distribution possible")
    elif vol_ratio < 0.5:
        reasons.append("Low relative volume — lack of participation")

    # Volatility assessment
    if volatility < 20:
        score += 5
        reasons.append("Low volatility — stable price action")
        risk_flags.append("low")
    elif volatility > 40:
        score -= 5
        reasons.append("High volatility — elevated price risk")
        risk_flags.append("high")
    else:
        risk_flags.append("moderate")

    # Beta assessment
    if beta < 0.8:
        score += 5
        reasons.append(f"Low beta ({beta}) — defensive characteristics")
    elif beta > 1.5:
        score -= 5
        reasons.append(f"High beta ({beta}) — amplified market moves")

    # Valuation check
    pe = d.get("pe_ratio")
    if pe and pe < 15:
        score += 10
        reasons.append(f"Attractive valuation with P/E of {pe}")
    elif pe and pe > 35:
        score -= 5
        reasons.append(f"Premium valuation with P/E of {pe}")

    # MACD analysis
    macd_h = d.get("macd_histogram", 0)
    if macd_h > 0:
        score += 5
        reasons.append("MACD histogram positive — momentum building")
    elif macd_h < 0:
        score -= 3
        reasons.append("MACD histogram negative — momentum fading")

    # Analyst targets
    target = d.get("target_mean")
    if target and target > price:
        upside_pct = round((target - price) / price * 100, 1)
        reasons.append(f"Analyst consensus target {upside_pct}% above current price")
        score += 5

    # Final classification
    if score >= 30:
        recommendation = "BUY"
        conviction = "high"
    elif score >= 15:
        recommendation = "ACCUMULATE ON DIPS"
        conviction = "moderate"
    elif score >= 0:
        recommendation = "HOLD"
        conviction = "moderate"
    elif score >= -15:
        recommendation = "REDUCE ON RALLY"
        conviction = "low"
    else:
        recommendation = "SELL"
        conviction = "low"

    risk_level = "low"
    if "high" in risk_flags:
        risk_level = "high"
    elif "moderate" in risk_flags or volatility > 30:
        risk_level = "moderate"

    confidence = min(max(50 + score, 20), 95)

    return {
        "symbol": d["symbol"],
        "recommendation": recommendation,
        "conviction": conviction,
        "confidence": confidence,
        "risk_level": risk_level,
        "score": score,
        "reasons": reasons,
        "current_price": price,
        "trend": d["trend"],
        "rsi": rsi,
        "momentum": "positive" if macd_h > 0 else "negative" if macd_h < 0 else "neutral",
        "valuation": "attractive" if pe and pe < 20 else "fair" if pe and pe < 30 else "premium" if pe else "unknown",
    }


class AssistantEngine:
    def __init__(self):
        self.openai_available = False
        self.client = None
        self._init_openai()

    def _init_openai(self):
        try:
            from openai import OpenAI
            import os
            key = os.getenv("OPENAI_API_KEY")
            if not key:
                try:
                    with open("config/api_keys.yaml") as f:
                        for line in f:
                            if "openai" in line.lower() and "key" in line.lower():
                                parts = line.split(":")
                                if len(parts) > 1:
                                    key = parts[1].strip().strip('"').strip("'")
                                    break
                except Exception:
                    pass
            if key and key != "OPTIONAL_IF_USED":
                self.client = OpenAI(api_key=key)
                self.openai_available = True
                logger.info("OpenAI client initialized")
            else:
                logger.info("No OpenAI key found — using intelligent template fallback")
        except ImportError:
            logger.info("openai package not installed — using intelligent template fallback")
        except Exception as e:
            logger.warning(f"OpenAI init failed: {e}")

    def chat(self, message: str, session_id: str = "default", user_id: Optional[int] = None) -> str:
        ctx = memory.get_context(session_id)
        holdings = _get_portfolio(user_id)

        intent = classify_intent(message, ctx)
        entities = extract_entities(message, ctx)

        memory.add_message(session_id, "user", message)
        logger.info(f"[{session_id}] intent={intent} entities={entities['tickers']}")

        if self.openai_available:
            reply = self._chat_openai(message, session_id, intent, entities, holdings, ctx)
        else:
            reply = self._chat_intelligent(message, session_id, intent, entities, holdings, ctx)

        memory.add_message(session_id, "assistant", reply)

        context_updates = {"last_intent": intent}
        if entities["tickers"]:
            context_updates["last_ticker"] = entities["tickers"][0]
        if holdings:
            context_updates["has_portfolio"] = True
        memory.update_context(session_id, context_updates)

        return reply

    def _chat_openai(self, message: str, session_id: str, intent: str,
                     entities: dict, holdings: List[Dict], ctx: dict) -> str:
        try:
            history = memory.get_history(session_id)

            portfolio_context = ""
            if holdings:
                pf = tool_analyze_portfolio(holdings)
                if "total_value" in pf:
                    portfolio_context = f"\n\nUSER PORTFOLIO DATA: {json.dumps(pf)}"

            risk_context = ""
            if holdings:
                try:
                    from backend.services.risk_engine import RiskEngine
                    eng = RiskEngine()
                    r = eng.analyze(holdings)
                    if r.get("status") == "ok":
                        risk_context = f"\n\nPORTFOLIO RISK METRICS: {json.dumps(r['command_center'])}"
                except Exception:
                    pass

            context_note = ""
            tickers = entities.get("tickers", [])
            if tickers:
                stock_data = tool_analyze_stock(tickers[0])
                if "error" not in stock_data:
                    context_note = f"\n\nSTOCK DATA: {json.dumps(stock_data)}"

            if entities.get("last_ticker_from_context") and not tickers:
                stock_data = tool_analyze_stock(entities["last_ticker_from_context"])
                if "error" not in stock_data:
                    context_note = f"\n\nREFERRED STOCK DATA (from previous context): {json.dumps(stock_data)}"
                    context_note += "\n\nIMPORTANT: The user is asking about the same stock as before without naming it explicitly. Use this data to answer."

            context_msg = (
                f"Current time: {datetime.now().isoformat()}\n"
                f"Detected intent: {intent}"
                f"{portfolio_context}{risk_context}{context_note}"
            )

            messages = history + [
                {"role": "system", "content": context_msg},
            ]

            tools = [
                {
                    "type": "function",
                    "function": {
                        "name": "analyze_stock",
                        "description": "Get detailed analysis of a stock including price, P/E, RSI, trend, volatility",
                        "parameters": {
                            "type": "object",
                            "properties": {"symbol": {"type": "string", "description": "Stock symbol to analyze"}},
                            "required": ["symbol"],
                        },
                    },
                },
                {
                    "type": "function",
                    "function": {
                        "name": "compare_stocks",
                        "description": "Compare two stocks side by side",
                        "parameters": {
                            "type": "object",
                            "properties": {
                                "symbol_a": {"type": "string"},
                                "symbol_b": {"type": "string"},
                            },
                            "required": ["symbol_a", "symbol_b"],
                        },
                    },
                },
                {
                    "type": "function",
                    "function": {
                        "name": "get_market_sentiment",
                        "description": "Get current market sentiment from major indices (Nifty, Sensex, S&P 500, NASDAQ)",
                        "parameters": {"type": "object", "properties": {}},
                    },
                },
                {
                    "type": "function",
                    "function": {
                        "name": "buy_sell_recommendation",
                        "description": "Get a buy/sell/hold recommendation for a stock with reasoning and confidence",
                        "parameters": {
                            "type": "object",
                            "properties": {"symbol": {"type": "string", "description": "Stock symbol to evaluate"}},
                            "required": ["symbol"],
                        },
                    },
                },
                {
                    "type": "function",
                    "function": {
                        "name": "simulate_crash",
                        "description": "Simulate portfolio impact during a market crash scenario",
                        "parameters": {"type": "object", "properties": {}},
                    },
                },
            ]

            resp = self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=messages,
                tools=tools,
                tool_choice="auto",
                max_tokens=1024,
                temperature=0.3,
            )

            choice = resp.choices[0]
            if choice.finish_reason == "tool_calls" and choice.message.tool_calls:
                for tc in choice.message.tool_calls:
                    args = json.loads(tc.function.arguments)
                    fn = tc.function.name
                    if fn == "analyze_stock":
                        result = tool_analyze_stock(args.get("symbol", ""))
                    elif fn == "compare_stocks":
                        result = tool_compare_stocks(
                            args.get("symbol_a", ""), args.get("symbol_b", "")
                        )
                    elif fn == "get_market_sentiment":
                        result = tool_get_market_sentiment()
                    elif fn == "buy_sell_recommendation":
                        sym = args.get("symbol", "")
                        stock_data = tool_analyze_stock(sym)
                        result = tool_buy_sell_recommendation(stock_data)
                    elif fn == "simulate_crash":
                        result = tool_simulate_crash(holdings)
                    else:
                        result = {"error": "Unknown function"}
                    messages.append(choice.message)
                    messages.append(
                        {"role": "tool", "tool_call_id": tc.id, "content": json.dumps(result)}
                    )

                final = self.client.chat.completions.create(
                    model="gpt-4o-mini",
                    messages=messages,
                    max_tokens=1024,
                    temperature=0.3,
                )
                reply = final.choices[0].message.content or self._format_contextual_fallback(
                    intent, entities, holdings, ctx
                )
            else:
                reply = choice.message.content or self._format_contextual_fallback(
                    intent, entities, holdings, ctx
                )

            return reply

        except Exception as e:
            logger.error(f"OpenAI chat failed: {e}")
            return self._chat_intelligent(message, session_id, intent, entities, holdings, ctx)

    def _chat_intelligent(self, message: str, session_id: str, intent: str,
                          entities: dict, holdings: List[Dict], ctx: dict) -> str:
        if intent == "greeting":
            return self._format_greeting(ctx)

        if intent == "help_request":
            return self._format_help()

        if intent == "stock_analysis":
            return self._handle_stock_analysis(message, entities, ctx)

        if intent == "buy_sell_recommendation":
            return self._handle_buy_sell(message, entities, ctx)

        if intent == "portfolio_health":
            return self._handle_portfolio_health(holdings)

        if intent == "diversification_check":
            return self._handle_diversification(holdings)

        if intent == "risk_assessment":
            return self._handle_risk_assessment(holdings)

        if intent == "stress_testing":
            return self._handle_stress_test(holdings)

        if intent == "compare_stocks":
            return self._handle_compare(message, entities, ctx)

        if intent == "market_outlook" or intent == "sentiment_analysis":
            return self._handle_market_sentiment()

        if intent == "goal_planning":
            return self._handle_goal_planning()

        if intent == "follow_up":
            return self._handle_follow_up(message, entities, ctx, holdings)

        return self._handle_fallback(message, entities, ctx)

    def _handle_stock_analysis(self, message: str, entities: dict, ctx: dict) -> str:
        ticker = None
        if entities["tickers"]:
            ticker = entities["tickers"][0]
        elif entities["last_ticker_from_context"]:
            ticker = entities["last_ticker_from_context"]
        else:
            for name, sym in SYMBOL_MAP.items():
                if name in message.lower():
                    ticker = sym
                    break

        if not ticker:
            return (
                "I'd be happy to analyze a stock. "
                "Could you please tell me which company you'd like me to look at?"
            )

        result = tool_analyze_stock(ticker)
        if "error" in result:
            return f"I wasn't able to find data for that symbol. Could you check the ticker and try again?"

        return self._format_story_stock_analysis(result)

    def _handle_buy_sell(self, message: str, entities: dict, ctx: dict) -> str:
        ticker = None
        msg_lower = message.lower()

        if entities["tickers"]:
            ticker = entities["tickers"][0]
        elif entities["last_ticker_from_context"]:
            ticker = entities["last_ticker_from_context"]
        else:
            for name, sym in SYMBOL_MAP.items():
                if name in msg_lower:
                    ticker = sym
                    break

        if not ticker:
            if any(w in msg_lower for w in ["buy", "invest", "recommend", "suggest"]):
                return (
                    "What type of investment are you looking for?\n\n"
                    "- Safe long-term\n"
                    "- Aggressive growth\n"
                    "- Dividend stocks\n"
                    "- Short-term momentum\n"
                    "- Low-risk defensive"
                )
            return (
                "I can help with that. Which stock or sector are you considering?"
            )

        stock_data = tool_analyze_stock(ticker)
        if "error" in stock_data:
            return f"I couldn't retrieve data for {ticker}. Please verify the symbol."

        rec = tool_buy_sell_recommendation(stock_data)
        return self._format_recommendation(rec)

    def _handle_portfolio_health(self, holdings: List[Dict]) -> str:
        if not holdings:
            return (
                "You don't have any portfolio data yet. "
                "Upload your holdings to get a comprehensive health check."
            )
        pf = tool_analyze_portfolio(holdings)
        if pf.get("status") == "empty":
            return (
                "You don't have any portfolio data yet. "
                "Upload your holdings to get a comprehensive health check."
            )
        return self._format_story_portfolio(pf)

    def _handle_diversification(self, holdings: List[Dict]) -> str:
        if not holdings:
            return "Upload your portfolio first and I'll analyze your diversification."

        pf = tool_analyze_portfolio(holdings)
        if pf.get("status") == "empty":
            return "Upload your portfolio first and I'll analyze your diversification."

        hhi = pf["concentration_hhi"]
        sector_exp = pf["sector_exposure"]

        lines = [f"**Diversification Analysis**\n"]

        if hhi < 15:
            lines.append("Your portfolio is well-diversified with low concentration risk.")
        elif hhi < 30:
            lines.append("Moderate concentration. Consider spreading across more positions.")
        else:
            lines.append("High concentration detected. Your portfolio is heavily dependent on few positions.")

        lines.append(f"\n**Concentration (HHI):** {hhi}")
        lines.append(f"**Total Holdings:** {pf['holdings_count']}")
        lines.append(f"\n**Sector Exposure:**")
        for sector, pct in sorted(sector_exp.items(), key=lambda x: -x[1]):
            bar = "\u2588" * int(pct / 5)
            lines.append(f"  {bar} {sector}: {pct}%")

        top = pf.get("top_holding", {})
        if top:
            lines.append(f"\n**Top Holding:** {top.get('symbol')} at {top.get('weight')}%")
            if top.get("weight", 0) > 20:
                lines.append(
                    "\n\u26a0 Single stock exposure exceeds 20%. "
                    "Consider reducing to manage stock-specific risk."
                )

        return "\n".join(lines)

    def _handle_risk_assessment(self, holdings: List[Dict]) -> str:
        if not holdings:
            return (
                "No portfolio data available for risk analysis. "
                "Upload your holdings first."
            )
        risk = tool_calculate_risk(holdings)
        if risk.get("status") != "ok" and risk.get("status") != "empty":
            risk_data = risk
            if "error" in risk:
                risk = {
                    "volatility": "N/A", "beta": "N/A", "var_95": "N/A",
                    "max_drawdown": "N/A", "sharpe_ratio": "N/A",
                    "defensive_score": "N/A", "risk_classification": "N/A",
                    "crash_7d": "N/A", "crash_30d": "N/A",
                    "liquidity_score": "N/A", "concentration_hhi": "N/A",
                    "top_holding_pct": "N/A", "weaknesses": [],
                }

        lines = [f"**Risk Profile**\n"]
        rc = risk.get("risk_classification", "N/A")
        if rc and rc != "N/A":
            risk_icons = {"low": "\u2705", "moderate": "\u26a0", "high": "\u26a0\ufe0f", "critical": "\u274c"}
            icon = risk_icons.get(rc.lower(), "\u26a0")
            lines.append(f"{icon} **Classification:** {rc.title()}")

        lines.append(f"**Defensive Score:** {risk.get('defensive_score', 'N/A')}/100")
        lines.append(f"**Volatility:** {risk.get('volatility', 'N/A')}%")
        lines.append(f"**Beta:** {risk.get('beta', 'N/A')}")
        lines.append(f"**VaR (95%):** {risk.get('var_95', 'N/A')}%")
        lines.append(f"**Max Drawdown:** -{risk.get('max_drawdown', 'N/A')}%")
        lines.append(f"**Sharpe Ratio:** {risk.get('sharpe_ratio', 'N/A')}")
        lines.append(f"**Crash Probability (30d):** {risk.get('crash_30d', 'N/A')}%")

        weaknesses = risk.get("weaknesses", [])
        if weaknesses:
            lines.append(f"\n**Key Concerns:**")
            for w in weaknesses[:3]:
                lines.append(f"  \u26a0 {w}")

        return "\n".join(lines)

    def _handle_stress_test(self, holdings: List[Dict]) -> str:
        if not holdings:
            return "No portfolio data to simulate. Upload your holdings first."
        crash = tool_simulate_crash(holdings)
        if crash.get("status") == "empty":
            return "No portfolio data to simulate."

        lines = [f"**Crash Simulation Results**\n"]
        severity = crash["severity"]
        severity_icons = {"critical": "\u274c", "high": "\u26a0\ufe0f", "moderate": "\u26a0"}
        lines.append(
            f"{severity_icons.get(severity, '\u26a0')} "
            f"Projected loss of **\u20b9{crash['total_loss']:,.2f}** "
            f"({crash['loss_pct']}%) on portfolio value of **\u20b9{crash['total_value']:,.2f}**"
        )
        lines.append(f"\n**Impact by Holding:**")
        for sym, impact in crash.get("impacts", {}).items():
            lines.append(f"  - {sym}: {impact['sector']} (-{impact['loss_pct']}%)")

        return "\n".join(lines)

    def _handle_compare(self, message: str, entities: dict, ctx: dict) -> str:
        symbols = entities.get("tickers", [])
        msg_lower = message.lower()

        if len(symbols) < 2:
            for name, sym in SYMBOL_MAP.items():
                if name in msg_lower and sym not in symbols:
                    symbols.append(sym)
                    if len(symbols) >= 2:
                        break

        if len(symbols) >= 2:
            result = tool_compare_stocks(symbols[0], symbols[1])
            if "error" not in result:
                return self._format_story_comparison(result)

        found_symbols = []
        for name, sym in SYMBOL_MAP.items():
            if name in msg_lower:
                found_symbols.append(sym)
        if len(found_symbols) >= 2:
            result = tool_compare_stocks(found_symbols[0], found_symbols[1])
            if "error" not in result:
                return self._format_story_comparison(result)

        if len(symbols) == 1:
            return (
                f"I have {symbols[0]} — which stock would you like to compare it with?"
            )

        return (
            "I'd be happy to compare two stocks. "
            "Please mention both companies, for example: \"Compare TCS and Infosys\"."
        )

    def _handle_market_sentiment(self) -> str:
        sentiment = tool_get_market_sentiment()
        if "error" in sentiment:
            return "Market sentiment data is currently unavailable. Please try again later."

        lines = [f"**Market Sentiment Overview**\n"]
        for name, data in sentiment.get("sentiment", {}).items():
            icon = "\u2705" if data["signal"] == "bullish" else "\u274c" if data["signal"] == "bearish" else "\u26a0"
            lines.append(f"{icon} **{name}**: {data['change_pct']:+.1f}% ({data['signal'].title()})")
            lines.append(f"   Volatility: {data['volatility']}%")

        overall = sentiment.get("sentiment", {})
        bullish_count = sum(1 for d in overall.values() if d.get("signal") == "bullish")
        bearish_count = sum(1 for d in overall.values() if d.get("signal") == "bearish")
        total = len(overall)

        if total > 0:
            lines.append(f"\n**Summary:** {bullish_count}/{total} indices bullish, {bearish_count}/{total} bearish")
            if bullish_count > bearish_count:
                lines.append("Broad market sentiment leans **positive**.")
            elif bearish_count > bullish_count:
                lines.append("Broad market sentiment leans **negative**.")
            else:
                lines.append("Markets are **mixed** — selective approach recommended.")

        return "\n".join(lines)

    def _handle_goal_planning(self) -> str:
        return (
            "I can help you plan your financial goals. "
            "Could you tell me:\n\n"
            "1. What is your goal? (retirement, home, education, wealth building)\n"
            "2. What is your target amount?\n"
            "3. What is your time horizon?\n"
            "4. What is your monthly investment capacity?"
        )

    def _handle_follow_up(self, message: str, entities: dict, ctx: dict, holdings: List[Dict]) -> str:
        last_intent = ctx.get("last_intent", "unknown")
        last_ticker = ctx.get("last_ticker")

        msg_lower = message.lower()

        if last_ticker:
            if any(w in msg_lower for w in ["buy", "sell", "invest", "recommend", "entry", "exit"]):
                stock_data = tool_analyze_stock(last_ticker)
                if "error" not in stock_data:
                    rec = tool_buy_sell_recommendation(stock_data)
                    return self._format_recommendation(rec)
                return f"Let me check on {last_ticker}..."
            if any(w in msg_lower for w in ["risk", "volatile", "safe", "danger"]):
                stock_data = tool_analyze_stock(last_ticker)
                if "error" not in stock_data:
                    return self._format_story_stock_analysis(stock_data, focus="risk")
            if any(w in msg_lower for w in ["price", "target", "upside", "downside"]):
                stock_data = tool_analyze_stock(last_ticker)
                if "error" not in stock_data:
                    return self._format_story_stock_analysis(stock_data, focus="price")

        if last_intent in ["portfolio_health", "risk_assessment"] and holdings:
            pf = tool_analyze_portfolio(holdings)
            if pf.get("status") != "empty":
                risk = tool_calculate_risk(holdings)
                result = {"portfolio": pf, "risk": risk}
                return self._format_combined_analysis(result)

        if last_intent == "market_outlook":
            sentiment = tool_get_market_sentiment()
            if "error" not in sentiment:
                return self._handle_market_sentiment()

        return self._format_contextual_fallback("follow_up", entities, holdings, ctx)

    def _handle_fallback(self, message: str, entities: dict, ctx: dict) -> str:
        ticker = _resolve_symbol_from_context(message, ctx)
        if ticker:
            result = tool_analyze_stock(ticker)
            if "error" not in result:
                return self._format_story_stock_analysis(result)

        msg_lower = message.lower()
        if any(w in msg_lower for w in ["stock", "share", "company", "nse", "bse"]):
            return (
                "Which stock would you like me to look at? Just mention the company name."
            )

        if any(w in msg_lower for w in ["suggest", "recommend", "idea", "opportunity"]):
            return (
                "What type of investment are you looking for?\n\n"
                "- Safe long-term\n"
                "- Aggressive growth\n"
                "- Dividend stocks\n"
                "- Short-term momentum\n"
                "- Low-risk defensive"
            )

        return (
            "I'm here to help with financial analysis. "
            "Feel free to ask about a specific stock, your portfolio, or market outlook."
        )

    def _format_story_stock_analysis(self, d: Dict, focus: str = "all") -> str:
        lines = []

        if focus == "risk":
            lines.append(
                f"**{d['symbol']}** has a beta of {d['beta']} and "
                f"{'elevated' if d['volatility'] > 30 else 'moderate' if d['volatility'] > 20 else 'low'} "
                f"volatility at {d['volatility']}%. "
                f"Its max drawdown over the past year is -{d['max_drawdown']}% "
                f"with a VaR(95%) of {d['var_95']}%."
            )
            return "\n".join(lines)

        if focus == "price":
            lines.append(
                f"**{d['symbol']}** is currently trading at \u20b9{d['price']:,.2f} "
                f"({'+' if d['change_pct'] >= 0 else ''}{d['change_pct']}% today). "
            )
            if d.get("target_mean"):
                upside = (d["target_mean"] - d["price"]) / d["price"] * 100
                lines.append(
                    f"Analyst consensus target is \u20b9{d['target_mean']:,.2f} "
                    f"({'+' if upside >= 0 else ''}{upside:.1f}% from current levels)."
                )
            return "\n".join(lines)

        struct = d["trend"]
        vol_desc = "elevated" if d["volatility"] > 35 else "moderate" if d["volatility"] > 20 else "low"
        rsi_desc = "oversold" if d["rsi"] < 35 else "overbought" if d["rsi"] > 70 else "neutral"

        lines.append(
            f"**{d['symbol']}** ({d['sector']}) is currently at **\u20b9{d['price']:,.2f}** "
            f"({'+' if d['change_pct'] >= 0 else ''}{d['change_pct']}% today)."
        )
        lines.append("")

        lines.append(f"The stock is in a **{struct}** trend with {vol_desc} volatility ({d['volatility']}%).")
        lines.append(f"RSI at **{d['rsi']}** ({rsi_desc} zone) and beta of **{d['beta']}**.")

        ma50_val = d.get("ma50")
        ma200_val = d.get("ma200")
        if ma50_val and ma200_val and not (isinstance(ma50_val, float) and (ma50_val != ma50_val)) and not (isinstance(ma200_val, float) and (ma200_val != ma200_val)):
            ma_status = "above" if ma50_val > ma200_val else "below"
            lines.append(
                f"The 50-day MA (\u20b9{ma50_val:,.2f}) is {ma_status} the 200-day MA "
                f"(\u20b9{ma200_val:,.2f}), confirming a {struct} bias."
            )

        pe = d.get("pe_ratio")
        if pe:
            val_desc = "reasonably valued" if pe < 25 else "at a premium" if pe < 40 else "at an expensive valuation"
            lines.append(f"P/E ratio of **{pe}** suggests the stock is {val_desc}.")

        lines.append("")
        lines.append(f"**Key Metrics:**")
        lines.append(f"  \u2022 Sharpe Ratio: {d['sharpe_ratio']}")
        lines.append(f"  \u2022 Max Drawdown: -{d['max_drawdown']}%")
        lines.append(f"  \u2022 VaR (95%): {d['var_95']}%")
        lines.append(f"  \u2022 52W Range: \u20b9{d['52w_low']:,.2f} - \u20b9{d['52w_high']:,.2f}")

        if d.get("target_mean"):
            upside = (d["target_mean"] - d["price"]) / d["price"] * 100
            lines.append(f"  \u2022 Analyst Target: \u20b9{d['target_mean']:,.2f} ({upside:+.1f}% upside)")

        return "\n".join(lines)

    def _format_recommendation(self, rec: Dict) -> str:
        if "error" in rec:
            return f"I couldn't generate a recommendation: {rec['error']}"

        lines = []
        symbol = rec["symbol"]
        rec_label = rec["recommendation"]
        confidence = rec["confidence"]
        risk_level = rec["risk_level"]

        momentum_desc = "positive" if rec.get("momentum") == "positive" else "weakening" if rec.get("momentum") == "negative" else "neutral"
        valuation = rec.get("valuation", "unknown")

        lines.append(
            f"**{symbol}** currently shows **{rec['trend']}** momentum with {momentum_desc} "
            f"momentum and {valuation} valuation."
        )
        lines.append("")
        lines.append(f"**Recommendation: {rec_label}**")
        lines.append("")
        lines.append("**Reasons:**")
        for reason in rec.get("reasons", []):
            lines.append(f"\u2022 {reason}")

        lines.append("")
        lines.append(f"**Risk:** {risk_level.title()}")
        lines.append(f"**Confidence:** {confidence}%")

        return "\n".join(lines)

    def _format_story_portfolio(self, pf: Dict) -> str:
        lines = []

        total_value = pf["total_value"]
        total_pnl = pf["total_pnl"]
        holdings_count = pf["holdings_count"]
        hhi = pf["concentration_hhi"]

        pnl_icon = "\u2705" if total_pnl >= 0 else "\u274c"
        lines.append(
            f"{pnl_icon} Your portfolio is worth **\u20b9{total_value:,.2f}** "
            f"across **{holdings_count}** positions with "
            f"a total P&L of **{'+' if total_pnl >= 0 else ''}\u20b9{total_pnl:,.2f}**."
        )
        lines.append("")

        if hhi < 15:
            lines.append("Diversification looks **healthy** with low concentration risk.")
        elif hhi < 30:
            lines.append("Concentration is **moderate** — consider adding more uncorrelated positions.")
        else:
            lines.append("Your portfolio is **highly concentrated**. Diversification is recommended.")

        top = pf.get("top_holding", {})
        if top:
            lines.append(
                f"Your largest position is **{top['symbol']}** at {top['weight']}% of portfolio."
            )

        best = pf.get("best_performer", {})
        if best:
            lines.append(
                f"Best performer is **{best['symbol']}** ({best['pnl_pct']:+.1f}%)."
            )

        lines.append(f"\n**Sector Exposure:**")
        sector_exp = pf.get("sector_exposure", {})
        for sector, pct in sorted(sector_exp.items(), key=lambda x: -x[1]):
            bar = "\u2588" * int(pct / 4)
            lines.append(f"  {bar} {sector}: {pct}%")

        return "\n".join(lines)

    def _format_story_comparison(self, d: Dict) -> str:
        a, b = d["stock_a"], d["stock_b"]
        c = d["comparison"]

        lines = [
            f"**{a['symbol']} vs {b['symbol']}**\n",
            f"{a['symbol']} is at \u20b9{a['price']:,.2f} while {b['symbol']} is at \u20b9{b['price']:,.2f}.",
        ]

        if a["pe_ratio"] and b["pe_ratio"]:
            lines.append(
                f"On valuation, {c['lower_pe']} has a lower P/E of "
                f"{a['pe_ratio'] if c['lower_pe'] == a['symbol'] else b['pe_ratio']} "
                f"versus {b['pe_ratio'] if c['lower_pe'] == a['symbol'] else a['pe_ratio']}."
            )
        if a["beta"] and b["beta"]:
            lines.append(
                f"From a risk perspective, {c['lower_beta']} is more defensive "
                f"with a beta of {a['beta'] if c['lower_beta'] == a['symbol'] else b['beta']} "
                f"vs {b['beta'] if c['lower_beta'] == a['symbol'] else a['beta']}."
            )
        lines.append(
            f"{c['better_sharpe']} offers better risk-adjusted returns "
            f"(Sharpe: {a['sharpe_ratio'] if c['better_sharpe'] == a['symbol'] else b['sharpe_ratio']} "
            f"vs {b['sharpe_ratio'] if c['better_sharpe'] == a['symbol'] else a['sharpe_ratio']})."
        )
        lines.append("")
        lines.append(f"| Metric | {a['symbol']} | {b['symbol']} |")
        lines.append(f"|---|---|---|")
        lines.append(f"| Price | \u20b9{a['price']:,.2f} | \u20b9{b['price']:,.2f} |")
        lines.append(f"| P/E | {a['pe_ratio'] or 'N/A'} | {b['pe_ratio'] or 'N/A'} |")
        lines.append(f"| Beta | {a['beta']} | {b['beta']} |")
        lines.append(f"| Volatility | {a['volatility']}% | {b['volatility']}% |")
        lines.append(f"| Sharpe | {a['sharpe_ratio']} | {b['sharpe_ratio']} |")
        lines.append(f"| Trend | {a['trend'].title()} | {b['trend'].title()} |")

        return "\n".join(lines)

    def _format_combined_analysis(self, result: Dict) -> str:
        pf = result.get("portfolio", {})
        risk = result.get("risk", {})
        lines = []

        if pf:
            lines.append(self._format_story_portfolio(pf))
            lines.append("")

        if risk and risk.get("status") != "error":
            lines.append(f"**Risk Summary:** {risk.get('risk_classification', 'N/A').title()}")
            lines.append(f"Volatility: {risk.get('volatility', 'N/A')}% | "
                         f"VaR: {risk.get('var_95', 'N/A')}% | "
                         f"Sharpe: {risk.get('sharpe_ratio', 'N/A')}")
            weaknesses = risk.get("weaknesses", [])
            if weaknesses:
                lines.append("**Concerns:**")
                for w in weaknesses[:2]:
                    lines.append(f"\u26a0 {w}")

        return "\n".join(lines)

    def _format_greeting(self, ctx: dict) -> str:
        name = ctx.get("user_name", "")
        greeting = "Hello" if not name else f"Hello, {name}"
        return (
            f"{greeting}. I'm your financial intelligence assistant. "
            "How can I help you today?"
        )

    def _format_help(self) -> str:
        return (
            "Here's what I can do:\n\n"
            "\u2022 **Stock Analysis** — real-time metrics, trends, and signals\n"
            "\u2022 **Buy/Sell Guidance** — data-backed recommendations\n"
            "\u2022 **Portfolio Health** — comprehensive portfolio review\n"
            "\u2022 **Risk Assessment** — VaR, drawdown, volatility analysis\n"
            "\u2022 **Diversification** — sector exposure and concentration check\n"
            "\u2022 **Compare Stocks** — side-by-side comparison\n"
            "\u2022 **Market Sentiment** — index-level market overview\n"
            "\u2022 **Stress Testing** — crash simulation on your portfolio\n\n"
            "Just ask naturally. For example: \"Analyze TCS\" or \"Should I buy HDFC Life?\""
        )

    def _format_contextual_fallback(self, intent: str, entities: dict,
                                    holdings: List[Dict], ctx: dict) -> str:
        ticker = entities.get("last_ticker_from_context")
        if ticker:
            stock_data = tool_analyze_stock(ticker)
            if "error" not in stock_data:
                return self._format_story_stock_analysis(stock_data)

        if holdings:
            pf = tool_analyze_portfolio(holdings)
            if pf.get("status") != "empty":
                return self._format_story_portfolio(pf)

        return (
            "I'm here to help with financial analysis. "
            "Feel free to ask about a stock, your portfolio, or market outlook."
        )

    def get_history(self, session_id: str) -> List[Dict]:
        return memory.get_history(session_id)

    def clear_history(self, session_id: str):
        memory.clear(session_id)
