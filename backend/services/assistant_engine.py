"""
Portfolio-Aware Wealth Management Copilot

No hardcoded data. No mock responses. No fake analysis.
Every answer uses real data from the authenticated user's Supabase records.
"""

import json
import logging
import re
import math
from typing import Dict, List, Optional, Any
from datetime import datetime

import yfinance as yf
import numpy as np

from backend.services.supabase_service import supabase_service

logger = logging.getLogger("AssistantEngine")

# ============================================================
# SYMBOL MAPPING
# ============================================================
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
    "kotak bank": "KOTAKBANK.NS", "kotakmahindra": "KOTAKBANK.NS",
    "axis bank": "AXISBANK.NS", "axisbank": "AXISBANK.NS",
    "nestle": "NESTLEIND.NS", "nestlé": "NESTLEIND.NS",
    "apple": "AAPL", "microsoft": "MSFT", "google": "GOOGL", "amazon": "AMZN",
    "meta": "META", "tesla": "TSLA", "nvidia": "NVDA",
}

RISK_FREE_RATE = 0.065


# ============================================================
# USER CONTEXT LOADER (PLACEHOLDER)
# ============================================================
def _load_user_context(user_id: str) -> dict:
    """
    Load ALL data for the authenticated user from Supabase.
    Returns a dict with all available data — never hardcoded.
    Returns empty fields for any data that doesn't exist.
    """
    ctx: dict = {
        "user_id": user_id,
        "profile": None,
        "portfolio": None,
        "holdings": [],
        "goals": [],
        "goal_profiles": [],
        "goal_projections": [],
        "goal_insights": [],
        "goal_recommendations": [],
        "risk_report": None,
        "trust_report": None,
        "watchlist": [],
        "portfolio_preferences": None,
    }

    if not supabase_service.is_available:
        logger.warning(f"[ASSISTANT] Supabase not available for user={user_id}")
        return ctx

    try:
        ctx["profile"] = supabase_service.get_profile(user_id)
    except Exception as e:
        logger.warning(f"[ASSISTANT] load profile: {e}")

    try:
        portfolio = supabase_service.get_portfolio(user_id)
        ctx["portfolio"] = portfolio
        if portfolio:
            ctx["holdings"] = supabase_service.get_holdings(portfolio["id"])
    except Exception as e:
        logger.warning(f"[ASSISTANT] load portfolio: {e}")

    try:
        ctx["goals"] = supabase_service.get_goals(user_id)
    except Exception as e:
        logger.warning(f"[ASSISTANT] load goals: {e}")

    try:
        ctx["goal_profiles"] = supabase_service.get_goal_profiles(user_id)
    except Exception as e:
        logger.warning(f"[ASSISTANT] load goal profiles: {e}")

    if ctx["goals"]:
        try:
            first = ctx["goals"][0]
            gid = first["id"]
            ctx["goal_projections"] = supabase_service.get_goal_projections(gid)
            ctx["goal_recommendations"] = supabase_service.get_goal_recommendations(gid)
            ctx["goal_insights"] = supabase_service.get_goal_insights(user_id, gid)
        except Exception as e:
            logger.warning(f"[ASSISTANT] load goal details: {e}")

    try:
        if portfolio:
            ctx["risk_report"] = supabase_service.get_risk_report(portfolio["id"])
            ctx["trust_report"] = supabase_service.get_trust_report(portfolio["id"])
    except Exception as e:
        logger.warning(f"[ASSISTANT] load reports: {e}")

    try:
        ctx["watchlist"] = supabase_service.get_watchlist(user_id)
    except Exception as e:
        logger.warning(f"[ASSISTANT] load watchlist: {e}")

    try:
        ctx["portfolio_preferences"] = supabase_service.get_portfolio_preferences(user_id)
    except Exception as e:
        logger.warning(f"[ASSISTANT] load prefs: {e}")

    logger.info(f"[ASSISTANT] Context loaded for user={user_id}: "
                f"holdings={len(ctx['holdings'])}, goals={len(ctx['goals'])}, "
                f"watchlist={len(ctx['watchlist'])}")
    return ctx


# ============================================================
# REAL PORTFOLIO CALCULATIONS
# ============================================================
def _compute_portfolio_summary(holdings: List[Dict]) -> Dict:
    """Compute portfolio metrics from actual holdings data. No mock data."""
    if not holdings:
        return {"status": "empty"}

    total_invested = 0.0
    total_current = 0.0
    sectors: Dict[str, float] = {}
    stock_details = []

    for h in holdings:
        symbol = h.get("symbol", "")
        qty = float(h.get("quantity", 0))
        avg_price = float(h.get("avg_price", 0))

        # Try to fetch current price
        current_price = avg_price
        try:
            sym = symbol
            if not sym.endswith(".NS") and not sym.startswith("^"):
                sym = sym + ".NS"
            ticker = yf.Ticker(sym)
            info = ticker.info or {}
            live = info.get("currentPrice") or info.get("regularMarketPrice")
            if live and float(live) > 0:
                current_price = float(live)
        except Exception:
            pass

        invested = qty * avg_price
        current_value = qty * current_price
        pnl = current_value - invested
        pnl_pct = ((current_price - avg_price) / avg_price * 100) if avg_price > 0 else 0.0
        sector = h.get("sector") or "Unknown"

        total_invested += invested
        total_current += current_value
        sectors[sector] = sectors.get(sector, 0) + current_value

        stock_details.append({
            "symbol": symbol,
            "quantity": qty,
            "avg_price": round(avg_price, 2),
            "current_price": round(current_price, 2),
            "invested": round(invested, 2),
            "value": round(current_value, 2),
            "pnl": round(pnl, 2),
            "pnl_pct": round(pnl_pct, 2),
            "sector": sector,
        })

    if total_current <= 0:
        return {"status": "empty"}

    # Compute weights
    for s in stock_details:
        s["weight"] = round((s["value"] / total_current) * 100, 1)

    # Sector allocation
    sector_allocation = {
        k: round((v / total_current) * 100, 1)
        for k, v in sorted(sectors.items(), key=lambda x: -x[1])
    }

    # Concentration (HHI)
    weights = np.array([s["weight"] / 100 for s in stock_details])
    hhi = round(float(np.sum(weights ** 2)) * 100, 1)

    top_holding = max(stock_details, key=lambda x: x["weight"]) if stock_details else None
    top_pnl = max(stock_details, key=lambda x: abs(x["pnl"])) if stock_details else None

    return {
        "status": "ok",
        "total_value": round(total_current, 2),
        "total_invested": round(total_invested, 2),
        "total_pnl": round(total_current - total_invested, 2),
        "holdings_count": len(stock_details),
        "sectors_count": len(sector_allocation),
        "sector_allocation": sector_allocation,
        "holdings": stock_details,
        "top_holding": top_holding,
        "best_performer": top_pnl,
        "concentration_hhi": hhi,
        "diversification_score": round(max(0, min(100, 100 - hhi)), 1),
    }


def _compute_goal_summary(goals: List[Dict]) -> Dict:
    """Compute goal metrics from actual goal data. No mock data."""
    if not goals:
        return {"status": "empty"}

    total_target = 0.0
    total_current = 0.0
    active_goals = 0
    goal_details = []

    for g in goals:
        target = float(g.get("target_amount", 0))
        current = float(g.get("current_amount", 0))
        monthly = float(g.get("monthly_contribution", 0))
        status = g.get("status", "active")

        total_target += target
        total_current += current
        if status == "active":
            active_goals += 1

        progress = round((current / target * 100), 1) if target > 0 else 0
        gap = round(target - current, 2)

        goal_details.append({
            "id": g.get("id", ""),
            "name": g.get("name", "Unnamed Goal"),
            "type": g.get("goal_type", "custom"),
            "target": target,
            "current": current,
            "monthly_contribution": monthly,
            "progress_pct": progress,
            "gap": gap,
            "status": status,
            "target_date": g.get("target_date", ""),
        })

    return {
        "status": "ok",
        "total_goals": len(goals),
        "active_goals": active_goals,
        "total_target": round(total_target, 2),
        "total_current": round(total_current, 2),
        "total_gap": round(total_target - total_current, 2),
        "overall_progress": round((total_current / total_target * 100), 1) if total_target > 0 else 0,
        "goals": goal_details,
    }


# ============================================================
# SYMBOL RESOLUTION (from user message)
# ============================================================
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


# ============================================================
# STOCK ANALYSIS TOOL (real market data from yfinance)
# ============================================================
def tool_analyze_stock(symbol: str) -> Dict:
    """Fetch real-time stock data from yfinance."""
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
            "current_price": float(price),
            "target_mean": info.get("targetMeanPrice", None),
        }
    except Exception as e:
        logger.warning(f"analyze_stock({symbol}) failed: {e}")
        return {"error": str(e), "symbol": symbol}


# ============================================================
# RESPONSE BUILDERS (all use real user data)
# ============================================================

def _build_portfolio_response(uc: dict) -> str:
    """Build portfolio analysis from actual holdings data."""
    holdings = uc.get("holdings", [])
    if not holdings:
        return "You don't have any portfolio holdings yet. Upload your portfolio to get a comprehensive analysis."

    summary = _compute_portfolio_summary(holdings)
    if summary.get("status") == "empty":
        return "Your portfolio appears to be empty. Add holdings to get started."

    lines = []
    total_val = summary["total_value"]
    total_pnl = summary["total_pnl"]
    pnl_pct = round((total_pnl / max(summary["total_invested"], 1)) * 100, 1)
    pnl_icon = "✅" if total_pnl >= 0 else "❌"

    lines.append(f"**Portfolio Summary**")
    lines.append("")
    lines.append(f"{pnl_icon} **Total Value:** ₹{total_val:,.2f}")
    lines.append(f"**Total Invested:** ₹{summary['total_invested']:,.2f}")
    lines.append(f"**P&L:** {'+' if total_pnl >= 0 else ''}₹{total_pnl:,.2f} ({pnl_pct:+.1f}%)")
    lines.append(f"**Holdings:** {summary['holdings_count']} positions across {summary['sectors_count']} sectors")
    lines.append("")

    # Diversification
    div_score = summary["diversification_score"]
    if div_score >= 70:
        lines.append(f"**Diversification:** Score {div_score} — Well diversified")
    elif div_score >= 40:
        lines.append(f"**Diversification:** Score {div_score} — Moderate concentration, consider broadening")
    else:
        lines.append(f"**Diversification:** Score {div_score} — Highly concentrated, reduce concentration risk")
    lines.append("")

    # Top holdings
    lines.append("**Top Holdings by Weight:**")
    sorted_holdings = sorted(summary["holdings"], key=lambda x: -x["weight"])
    for h in sorted_holdings[:5]:
        pnl_str = f"{'+' if h['pnl'] >= 0 else ''}₹{h['pnl']:,.2f} ({h['pnl_pct']:+.1f}%)"
        bar = "█" * max(1, int(h["weight"] / 4))
        lines.append(f"  {bar} {h['symbol']}: {h['weight']}% | {pnl_str}")

    lines.append("")
    lines.append("**Sector Allocation:**")
    for sector, pct in sorted(summary["sector_allocation"].items(), key=lambda x: -x[1]):
        bar = "█" * max(1, int(pct / 4))
        lines.append(f"  {bar} {sector}: {pct}%")

    return "\n".join(lines)


def _build_risk_response(uc: dict) -> str:
    """Build risk analysis from actual risk_report data."""
    risk = uc.get("risk_report")
    holdings = uc.get("holdings", [])

    if risk:
        # Use stored risk report
        lines = []
        lines.append("**Risk Profile**")
        lines.append("")
        rs = risk.get("risk_score")
        if rs is not None:
            icon = "✅" if rs <= 35 else "⚠️" if rs <= 60 else "🔴"
            lines.append(f"{icon} **Risk Score:** {rs}/100")
        bs = risk.get("portfolio_beta")
        if bs is not None:
            lines.append(f"**Portfolio Beta:** {bs}")
        vol = risk.get("portfolio_volatility")
        if vol is not None:
            lines.append(f"**Volatility:** {vol}%")
        sharpe = risk.get("sharpe_ratio")
        if sharpe is not None:
            lines.append(f"**Sharpe Ratio:** {sharpe}")
        crash = risk.get("crash_risk")
        if crash is not None:
            lines.append(f"**Crash Risk (30d):** {crash}/100")
        health = risk.get("health_score")
        if health is not None:
            lines.append(f"**Health Score:** {health}/100")
        div_score = risk.get("diversification_score")
        if div_score is not None:
            lines.append(f"**Diversification:** {div_score}/100")

        weaknesses = risk.get("weaknesses", [])
        if isinstance(weaknesses, str):
            try:
                weaknesses = json.loads(weaknesses)
            except:
                weaknesses = [weaknesses]
        if weaknesses and len(weaknesses) > 0:
            lines.append("")
            lines.append("**Key Concerns:**")
            for w in weaknesses[:4]:
                lines.append(f"  ⚠️ {w}")

        recommendations = risk.get("recommendations", [])
        if isinstance(recommendations, str):
            try:
                recommendations = json.loads(recommendations)
            except:
                recommendations = [recommendations]
        if recommendations and len(recommendations) > 0:
            lines.append("")
            lines.append("**Recommendations:**")
            for r in recommendations[:4]:
                lines.append(f"  • {r}")

        if not lines:
            return "Risk report data is available but incomplete. Please regenerate your portfolio analysis."
        return "\n".join(lines)

    elif holdings:
        # Compute live from holdings
        summary = _compute_portfolio_summary(holdings)
        if summary.get("status") != "empty":
            lines = []
            lines.append("**Risk Profile (from holdings data)**")
            lines.append("")
            lines.append(f"**Diversification Score:** {summary['diversification_score']}/100")
            lines.append(f"**Concentration (HHI):** {summary['concentration_hhi']}")
            lines.append(f"**Holdings:** {summary['holdings_count']}")
            top = summary.get("top_holding", {})
            if top:
                lines.append(f"**Top Holding:** {top['symbol']} at {top['weight']}%")
                if top["weight"] > 20:
                    lines.append("  ⚠️ Single stock exposure exceeds 20% — high concentration risk")
            return "\n".join(lines)

    return "No risk data available. Upload your portfolio and run an analysis first."


def _build_trust_response(uc: dict) -> str:
    """Build trust analysis from actual trust_report data."""
    trust = uc.get("trust_report")

    if trust:
        lines = []
        lines.append("**Trust Analysis**")
        lines.append("")
        ts = trust.get("trust_score")
        if ts is not None:
            icon = "✅" if ts >= 70 else "⚠️" if ts >= 40 else "🔴"
            lines.append(f"{icon} **Trust Score:** {ts}/100")
        rs = trust.get("risk_score")
        if rs is not None:
            lines.append(f"**Risk Score:** {rs}/100")
        div = trust.get("diversification_score")
        if div is not None:
            lines.append(f"**Diversification:** {div}/100")
        health = trust.get("health_score")
        if health is not None:
            lines.append(f"**Health Score:** {health}/100")

        if not lines:
            return "Trust report data is available but incomplete."
        return "\n".join(lines)

    return "No trust data available. Run a portfolio analysis to generate trust scores."


def _build_goal_response(uc: dict) -> str:
    """Build goal analysis from actual goal data."""
    goals = uc.get("goals", [])
    if not goals:
        return "You haven't set any financial goals yet. Create goals in the Goals section to track your progress."

    summary = _compute_goal_summary(goals)
    if summary.get("status") == "empty":
        return "No goal data available."

    lines = []
    lines.append("**Goals Overview**")
    lines.append("")
    lines.append(f"**Active Goals:** {summary['active_goals']}/{summary['total_goals']}")
    lines.append(f"**Total Target:** ₹{summary['total_target']:,.2f}")
    lines.append(f"**Total Saved:** ₹{summary['total_current']:,.2f}")
    lines.append(f"**Overall Progress:** {summary['overall_progress']}%")
    lines.append("")

    for g in summary["goals"]:
        pct = g["progress_pct"]
        icon = "✅" if pct >= 80 else "✅" if pct >= 50 else "⚠️" if pct >= 25 else "🔴"
        bar = "█" * max(1, int(pct / 5))
        lines.append(f"{icon} **{g['name']}** ({g['type'].title()})")
        lines.append(f"   {bar} {pct}% — ₹{g['current']:,.0f} / ₹{g['target']:,.0f}")
        if g["gap"] > 0:
            lines.append(f"   Gap: ₹{g['gap']:,.0f} | Monthly: ₹{g['monthly_contribution']:,.0f}")
        if g.get("target_date"):
            lines.append(f"   Target: {g['target_date']}")
        lines.append("")

    return "\n".join(lines)


def _build_watchlist_response(uc: dict) -> str:
    """Build watchlist summary from actual watchlist data."""
    watchlist = uc.get("watchlist", [])
    if not watchlist:
        return "Your watchlist is empty. Add stocks to track them."
    lines = ["**Watchlist**", ""]
    for w in watchlist:
        sym = w.get("symbol", "")
        name = w.get("company_name", "")
        data = tool_analyze_stock(sym)
        if "error" not in data:
            pct = data["change_pct"]
            icon = "📈" if pct >= 0 else "📉"
            lines.append(f"{icon} **{data['symbol']}** ({name or data['sector']}): ₹{data['price']:,.2f} ({pct:+.1f}%)")
        else:
            lines.append(f"• **{sym}** ({name or 'Unknown'})")
    return "\n".join(lines)


def _build_full_context_response(uc: dict, question: str) -> str:
    """Build a comprehensive response using ALL available user data."""
    sections = []

    # Portfolio section
    holdings = uc.get("holdings", [])
    if holdings:
        pf = _compute_portfolio_summary(holdings)
        if pf.get("status") != "empty":
            lines = [
                "**Portfolio Summary**",
                "",
                f"• **Total Value:** ₹{pf['total_value']:,.2f}",
                f"• **Total Invested:** ₹{pf['total_invested']:,.2f}",
                f"• **P&L:** {'+' if pf['total_pnl'] >= 0 else ''}₹{pf['total_pnl']:,.2f}",
                f"• **Holdings:** {pf['holdings_count']} stocks across {pf['sectors_count']} sectors",
                f"• **Diversification:** {pf['diversification_score']}/100",
            ]
            top = pf.get("top_holding", {})
            if top:
                lines.append(f"• **Top Holding:** {top['symbol']} ({top['weight']}%)")
            sections.append("\n".join(lines))

    # Risk section
    risk = uc.get("risk_report")
    if risk:
        lines = ["**Risk Analysis**", ""]
        rs = risk.get("risk_score")
        if rs is not None:
            lines.append(f"• **Risk Score:** {rs}/100")
        crash = risk.get("crash_risk") or risk.get("crash_probability")
        if crash is not None:
            lines.append(f"• **Crash Risk:** {crash}/100")
        weaknesses = risk.get("weaknesses", [])
        if isinstance(weaknesses, str):
            try:
                weaknesses = json.loads(weaknesses)
            except:
                pass
        if weaknesses and len(weaknesses) > 0:
            lines.append(f"• **Top Concern:** {weaknesses[0]}")
        sections.append("\n".join(lines))

    # Goals section
    goals = uc.get("goals", [])
    if goals:
        gs = _compute_goal_summary(goals)
        if gs.get("status") != "empty":
            lines = ["**Goals**", ""]
            lines.append(f"• **Active Goals:** {gs['active_goals']}/{gs['total_goals']}")
            lines.append(f"• **Overall Progress:** {gs['overall_progress']}%")
            for g in gs["goals"][:3]:
                lines.append(f"• **{g['name']}:** {g['progress_pct']}% — ₹{g['gap']:,.0f} remaining")
            sections.append("\n".join(lines))

    # Trust section
    trust = uc.get("trust_report")
    if trust:
        ts = trust.get("trust_score")
        if ts is not None:
            sections.append(f"**Trust Score:** {ts}/100")

    if not sections:
        return ("I don't have enough data to provide a comprehensive analysis. "
                "Please upload your portfolio and set up your goals first.")

    return "\n\n".join(sections)


# ============================================================
# MAIN ENGINE
# ============================================================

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
                logger.info("No OpenAI key — using template responses with real user data")
        except ImportError:
            logger.info("openai package not installed — using template responses with real user data")
        except Exception as e:
            logger.warning(f"OpenAI init failed: {e}")

    def chat(self, message: str, session_id: str = "default", user_id: Optional[str] = None) -> str:
        """
        Main chat handler.
        Always loads real user data. Never uses hardcoded or mock data.
        """
        if not user_id:
            return "Please log in to use the AI assistant."

        # Load ALL user data from Supabase
        user_context = _load_user_context(user_id)

        # Save the user message to Supabase
        try:
            supabase_service.save_conversation_message(user_id, "user", message, {"session_id": session_id})
        except Exception as e:
            logger.warning(f"Failed to save user message: {e}")

        # Generate response based on real user data
        reply = self._generate_response(message, user_context, user_id, session_id)

        # Save the assistant response to Supabase
        try:
            supabase_service.save_conversation_message(user_id, "assistant", reply, {"session_id": session_id})
        except Exception as e:
            logger.warning(f"Failed to save assistant message: {e}")

        return reply

    def _generate_response(self, message: str, uc: dict, user_id: str, session_id: str) -> str:
        """Generate a response using real user data. No hardcoded content."""
        msg_lower = message.lower().strip()

        # Determine intent from message
        has_portfolio = len(uc.get("holdings", [])) > 0
        has_goals = len(uc.get("goals", [])) > 0
        has_watchlist = len(uc.get("watchlist", [])) > 0

        # Explicit intent detection
        is_portfolio_q = any(w in msg_lower for w in [
            "portfolio", "holdings", "my stocks", "my investments", "my positions",
            "what do i own", "show me my", "my portfolio value"
        ])
        is_risk_q = any(w in msg_lower for w in [
            "risk", "risk profile", "how risky", "am i safe",
            "value at risk", "var", "drawdown", "volatility"
        ])
        is_goal_q = any(w in msg_lower for w in [
            "goal", "retire", "target", "save for", "financial freedom",
            "how much do i need", "am i on track", "sip"
        ])
        is_trust_q = any(w in msg_lower for w in [
            "trust", "trust score", "how trustworthy", "quality"
        ])
        is_watchlist_q = any(w in msg_lower for w in [
            "watchlist", "tracking", "monitoring"
        ])
        is_analyze = any(w in msg_lower for w in [
            "analyze", "analysis", "review", "summary", "overview",
            "how am i doing", "health", "checkup", "full report"
        ])
        is_stock_q = any(w in msg_lower for w in [
            "stock", "share", "company", "nse", "bse", "buy", "sell"
        ]) and not is_portfolio_q
        is_compare = any(w in msg_lower for w in ["compare", "vs", "versus"])
        is_market = any(w in msg_lower for w in [
            "market", "sensex", "nifty", "outlook", "sentiment"
        ])
        is_help = any(w in msg_lower for w in ["help", "what can you do", "capabilities"])
        is_greeting = any(w in msg_lower for w in [
            "hi", "hello", "hey", "good morning", "good evening", "namaste"
        ])

        # If OpenAI is available, use it with full user context
        if self.openai_available:
            return self._chat_openai(message, uc, user_id, session_id)

        # Otherwise use template responses built from REAL data
        if is_greeting:
            name = (uc.get("profile") or {}).get("full_name", "")
            greeting = f"Hello, {name}!" if name else "Hello!"
            return f"{greeting} I'm your AI wealth management copilot. Ask me about your portfolio, risk, goals, or market insights."

        if is_help:
            caps = []
            if has_portfolio:
                caps.append("• **Portfolio Analysis** — Review your holdings, diversification, sector allocation, and performance")
            if has_goals:
                caps.append("• **Goal Tracking** — Check goal progress, required SIP, target gaps")
            caps.append("• **Risk Assessment** — Analyze your risk profile, crash risk, and concentration risk")
            caps.append("• **Stock Analysis** — Get real-time stock data, trends, and technical indicators")
            caps.append("• **Market Sentiment** — View market outlook across major indices")
            if has_watchlist:
                caps.append("• **Watchlist** — Track stocks you're watching")
            lines = ["I can help you with:", ""] + caps + [
                "",
                "Just ask me anything, like:",
                '• "Analyze my portfolio"',
                '• "What is my risk profile?"',
                '• "Am I on track for my goals?"',
                '• "Analyze TCS"',
            ]
            return "\n".join(lines)

        if is_portfolio_q or is_analyze:
            # If analyzing a specific stock, redirect to stock analysis instead
            if is_analyze and not is_portfolio_q:
                for name, sym in SYMBOL_MAP.items():
                    if name in msg_lower:
                        data = tool_analyze_stock(sym)
                        if "error" not in data:
                            return _format_stock_analysis(data)
            return _build_portfolio_response(uc)

        if is_risk_q:
            return _build_risk_response(uc)

        if is_goal_q:
            return _build_goal_response(uc)

        if is_trust_q:
            return _build_trust_response(uc)

        if is_watchlist_q:
            return _build_watchlist_response(uc)

        if is_stock_q:
            # Try to find the stock symbol in the message
            ticker = None
            for name, sym in SYMBOL_MAP.items():
                if name in msg_lower:
                    ticker = sym
                    break

            if ticker:
                data = tool_analyze_stock(ticker)
                if "error" not in data:
                    return _format_stock_analysis(data)
                return f"I couldn't find data for that symbol. Please verify the ticker."

            return ("Which stock would you like me to analyze? Just mention the company name "
                    "(e.g., 'Analyze TCS' or 'Check Reliance').")

        if is_compare:
            symbols = []
            for name, sym in SYMBOL_MAP.items():
                if name in msg_lower:
                    symbols.append(sym)
                    if len(symbols) >= 2:
                        break
            if len(symbols) >= 2:
                a = tool_analyze_stock(symbols[0])
                b = tool_analyze_stock(symbols[1])
                if "error" not in a and "error" not in b:
                    return _format_comparison(a, b)
            if len(symbols) == 1:
                return f"I found {symbols[0]} — which stock would you like to compare it with?"
            return "Please mention two stocks to compare, e.g., 'Compare TCS and Infosys'."

        if is_market:
            return _format_market_sentiment()

        # Fallback: try to extract stock symbol for any unknown query
        ticker = None
        for name, sym in SYMBOL_MAP.items():
            if name in msg_lower:
                ticker = sym
                break
        if ticker:
            data = tool_analyze_stock(ticker)
            if "error" not in data:
                return _format_stock_analysis(data)

        # Last resort: give a comprehensive context-aware response
        context_resp = _build_full_context_response(uc, message)
        return context_resp + ("\n\nWhat specific aspect would you like to dive deeper into?" if "don't have enough data" not in context_resp else "")

    def _chat_openai(self, message: str, uc: dict, user_id: str, session_id: str) -> str:
        """Use OpenAI with full user context. No mock data."""
        try:
            from openai import OpenAI

            context_parts = []

            # Build user context for the AI
            profile = uc.get("profile", {})
            if profile:
                context_parts.append("USER PROFILE:")
                context_parts.append(json.dumps({
                    "name": profile.get("full_name", ""),
                    "risk_profile": profile.get("risk_profile", ""),
                    "investment_experience": profile.get("investment_experience", ""),
                }, indent=2))

            holdings = uc.get("holdings", [])
            if holdings:
                pf = _compute_portfolio_summary(holdings)
                if pf.get("status") != "empty":
                    context_parts.append("PORTFOLIO DATA:")
                    context_parts.append(json.dumps({
                        "total_value": pf["total_value"],
                        "total_invested": pf["total_invested"],
                        "total_pnl": pf["total_pnl"],
                        "diversification_score": pf["diversification_score"],
                        "holdings_count": pf["holdings_count"],
                        "sectors_count": pf["sectors_count"],
                        "sector_allocation": pf["sector_allocation"],
                        "holdings": pf["holdings"],
                    }, indent=2, default=str))

            risk = uc.get("risk_report", {})
            if risk:
                context_parts.append("RISK REPORT:")
                context_parts.append(json.dumps({
                    k: risk.get(k)
                    for k in ("risk_score", "health_score", "diversification_score",
                              "crash_risk", "crash_probability", "portfolio_beta",
                              "portfolio_volatility", "sharpe_ratio", "expected_return",
                              "top_holding", "weaknesses", "recommendations")
                    if risk.get(k) is not None
                }, indent=2, default=str))

            trust = uc.get("trust_report", {})
            if trust:
                context_parts.append("TRUST REPORT:")
                context_parts.append(json.dumps({
                    k: trust.get(k)
                    for k in ("trust_score", "risk_score", "health_score", "diversification_score")
                    if trust.get(k) is not None
                }, indent=2, default=str))

            goals = uc.get("goals", [])
            if goals:
                gs = _compute_goal_summary(goals)
                if gs.get("status") != "empty":
                    context_parts.append("GOALS DATA:")
                    context_parts.append(json.dumps(gs, indent=2, default=str))

            watchlist = uc.get("watchlist", [])
            if watchlist:
                context_parts.append("WATCHLIST:")
                context_parts.append(json.dumps([{"symbol": w.get("symbol"), "company": w.get("company_name")} for w in watchlist], indent=2))

            context_str = "\n\n".join(context_parts)

            system_prompt = """You are TrustWealth AI, a portfolio-aware wealth management copilot.

CRITICAL RULES:
1. NEVER use hardcoded values, fake numbers, or placeholder data
2. ONLY use the actual user data provided in the context below
3. If data for a field doesn't exist, say "Data not available" — don't invent numbers
4. Always reference the user's actual holdings, goals, and risk metrics
5. Keep responses structured: Summary → Analysis → Recommendations
6. Use tables for comparisons — use markdown table format
7. Every number you mention must come from the provided context
8. NEVER say "I'm having trouble connecting to the backend"
9. If the context has no portfolio data, guide the user to upload their holdings
10. Use the user's actual name from profile if available

User data context:
""" + context_str

            # Load conversation history from Supabase
            history = []
            try:
                conv = supabase_service.get_conversation_history(user_id, 20)
                for c in conv:
                    history.append({"role": c.get("role", "user"), "content": c.get("content", "")})
            except Exception:
                pass

            messages = [{"role": "system", "content": system_prompt}]
            if history:
                messages.extend(history[-10:])
            messages.append({"role": "user", "content": message})

            resp = self.client.chat.completions.create(
                model="gpt-4o-mini",
                messages=messages,
                max_tokens=1024,
                temperature=0.3,
            )

            return resp.choices[0].message.content or "I couldn't generate a response. Please try rephrasing your question."

        except Exception as e:
            logger.error(f"OpenAI chat failed: {e}")
            return self._generate_response(message, uc, user_id, session_id)

    def get_history(self, user_id: str, limit: int = 50) -> list:
        """Load conversation history from Supabase."""
        try:
            return supabase_service.get_conversation_history(user_id, limit)
        except Exception as e:
            logger.error(f"Failed to get history: {e}")
            return []

    def clear_history(self, user_id: str):
        """Conversation history is managed via the conversations routes. No-op here."""
        pass


# ============================================================
# FORMAT HELPERS
# ============================================================

def _format_stock_analysis(d: Dict) -> str:
    lines = [
        f"**{d['symbol']}** ({d['sector']})",
        "",
        f"**Price:** ₹{d['price']:,.2f} ({'+' if d['change_pct'] >= 0 else ''}{d['change_pct']}% today)",
        f"**Trend:** {d['trend'].title()} | **RSI:** {d['rsi']} | **Beta:** {d['beta']}",
        f"**Volatility:** {d['volatility']}% | **Sharpe:** {d['sharpe_ratio']}",
        "",
        "**Key Metrics:**",
        f"• P/E Ratio: {d['pe_ratio'] or 'N/A'}",
        f"• Max Drawdown: -{d['max_drawdown']}%",
        f"• VaR (95%): {d['var_95']}%",
        f"• 52W Range: ₹{d['52w_low']:,.2f} — ₹{d['52w_high']:,.2f}",
    ]
    if d.get("target_mean"):
        upside = ((d["target_mean"] - d["price"]) / d["price"]) * 100
        lines.append(f"• Analyst Target: ₹{d['target_mean']:,.2f} ({upside:+.1f}%)")
    ma50 = d.get("ma50")
    ma200 = d.get("ma200")
    if ma50 and ma200:
        lines.append(f"• MA50: ₹{ma50:,.2f} | MA200: ₹{ma200:,.2f}")
    return "\n".join(lines)


def _format_comparison(a: Dict, b: Dict) -> str:
    lines = [
        f"**{a['symbol']} vs {b['symbol']}**",
        "",
        f"| Metric | {a['symbol']} | {b['symbol']} |",
        "|---|---|---|",
        f"| Price | ₹{a['price']:,.2f} | ₹{b['price']:,.2f} |",
        f"| P/E | {a.get('pe_ratio', 'N/A') or 'N/A'} | {b.get('pe_ratio', 'N/A') or 'N/A'} |",
        f"| Beta | {a['beta']} | {b['beta']} |",
        f"| Volatility | {a['volatility']}% | {b['volatility']}% |",
        f"| Sharpe | {a['sharpe_ratio']} | {b['sharpe_ratio']} |",
        f"| Trend | {a['trend'].title()} | {b['trend'].title()} |",
        f"| RSI | {a['rsi']} | {b['rsi']} |",
        "",
        f"**Summary:** {a['symbol']} is {'more' if a['beta'] < b['beta'] else 'less'} defensive "
        f"(beta {a['beta']} vs {b['beta']}). "
        f"{a['symbol'] if a['sharpe_ratio'] > b['sharpe_ratio'] else b['symbol']} offers "
        f"better risk-adjusted returns.",
    ]
    return "\n".join(lines)


def _format_market_sentiment() -> str:
    try:
        import pandas as pd
        indices = ["^NSEI", "^BSESN", "^IXIC", "^GSPC"]
        data = yf.download(indices, period="1mo", interval="1d", progress=False)
        if data.empty:
            return "Market sentiment data is currently unavailable."
        if isinstance(data.columns, pd.MultiIndex):
            close = data["Close"]
        else:
            close = data

        lines = ["**Market Sentiment**", ""]
        name_map = {"^NSEI": "NIFTY 50", "^BSESN": "SENSEX", "^IXIC": "NASDAQ", "^GSPC": "S&P 500"}
        for col in close.columns:
            col_close = close[col].dropna()
            if len(col_close) < 5:
                continue
            ret = (col_close.iloc[-1] / col_close.iloc[-5] - 1) * 100
            label = "📈" if ret > 1 else "📉" if ret < -1 else "➡️"
            lines.append(f"{label} **{name_map.get(col, col)}**: {ret:+.1f}% (5d)")
        return "\n".join(lines)
    except Exception:
        return "Market sentiment data is currently unavailable."





# Singleton instance
engine = AssistantEngine()
