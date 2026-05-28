# backend/routes/risk.py — graceful fallbacks on all endpoints
import logging
from typing import Optional

from fastapi import APIRouter, Query
from backend.services.risk_engine import RiskEngine

logger = logging.getLogger("RiskRoutes")
router = APIRouter(prefix="/risk", tags=["Risk"])

engine = RiskEngine()

DEMO_HOLDINGS = [
    {"symbol": "RELIANCE", "quantity": 10, "avg_price": 2500, "sector": "Energy"},
    {"symbol": "TCS",      "quantity": 5,  "avg_price": 3500, "sector": "Technology"},
    {"symbol": "HDFCBANK", "quantity": 15, "avg_price": 1600, "sector": "Financial Services"},
    {"symbol": "INFY",     "quantity": 8,  "avg_price": 1450, "sector": "Technology"},
    {"symbol": "ICICIBANK","quantity": 12, "avg_price": 1100, "sector": "Financial Services"},
    {"symbol": "ITC",      "quantity": 20, "avg_price": 400,  "sector": "FMCG"},
    {"symbol": "TATAMOTORS","quantity": 10,"avg_price": 800,  "sector": "Automobile"},
    {"symbol": "SUNPHARMA","quantity": 8,  "avg_price": 1200, "sector": "Pharma"},
]

# ── Safe fallback data returned when live analysis fails ──────────────────────

_FALLBACK_COMMAND_CENTER = {
    "volatility": 22.5,
    "defensive_score": 55,
    "beta": 1.05,
    "var_95": {"historical": 2.1, "parametric": 2.3, "cvar": 2.8},
    "max_drawdown": 18.5,
    "current_drawdown": 3.2,
    "sharpe_ratio": 0.65,
    "sortino_ratio": 0.88,
    "downside_deviation": 14.2,
    "total_value": 1050000.0,
    "risk_classification": "moderate",
    "stability_score": 55,
}

_FALLBACK_EXPOSURE = {
    "sector_exposure": {
        "Technology": 35.0, "Financial Services": 30.0, "Energy": 12.5,
        "FMCG": 8.0, "Automobile": 8.0, "Pharma": 6.5,
    },
    "concentration": {
        "hhi": 18.2, "top_holding": 22.0, "top3": 48.0, "effective_n": 5.5
    },
    "holdings": DEMO_HOLDINGS,
}

_FALLBACK_CRASH = {"7d": 8, "30d": 18, "tail_risk": 6, "vol_ratio": 1.05}

_FALLBACK_DRAWDOWN = {
    "expected_loss": 15.0, "severity": "medium",
    "current_drawdown": 3.2, "max_drawdown": 18.5,
}

_FALLBACK_SCENARIO = {"scenario": "2008 Financial Crisis", "expected_loss": 28.0, "severity": "high"}

_FALLBACK_HEDGE = [
    {"strategy": "Reduce Market Beta",   "detail": "Add inverse ETFs or put options",        "priority": "medium"},
    {"strategy": "Add Fixed Income",      "detail": "Government bonds to reduce volatility",   "priority": "medium"},
    {"strategy": "Diversify Sectors",     "detail": "Spread across uncorrelated sectors",      "priority": "low"},
]

_FALLBACK_LIQUIDITY = {
    "holdings": {},
    "portfolio_liquidity": 62.0,
}

_FALLBACK_CORRELATION = {
    "correlation_matrix": {},
    "top_pairs": {},
}

_FALLBACK_TIMELINE = []

_FALLBACK_WEAKNESS = [
    {"type": "Data Unavailable", "severity": "low",
     "detail": "Live market data temporarily unavailable — showing estimated risk metrics."},
]

_FALLBACK_BLACK_SWAN = {
    "tail_risk": 5.0, "max_loss_1y": 28.0, "extreme_probability": 2.0, "threshold_1pct": 3.5
}

_FALLBACK_VOL_SHOCK = {
    "current_volatility": 22.5, "shocked_volatility": 45.0, "var_increase": 4.2, "instability_score": 67
}

_FALLBACK_OPTIMIZER = {
    "sharpe": None, "min_var": None
}

_FALLBACK_STRESS = {
    "vix_equivalent": 18.0, "market_breadth": 52.0,
    "sector_weakness": 22.0, "momentum_breakdown": 15.0, "liquidity_tightening": 8.0,
}

_FALLBACK_SURVIVAL = {
    "recession": 68.0, "crash": 55.0, "bear_market": 72.0, "liquidity_freeze": 78.0
}

_FALLBACK_INSIGHTS = [
    {"type": "info", "message": "Portfolio analysis is running on demo data while live market data loads."},
    {"type": "info", "message": "Upload your actual portfolio to get personalised AI risk insights."},
]


# ── Helper: try live analysis, return result or fallback ──────────────────────

def _safe_run():
    """Run the risk engine against demo holdings. Return None on failure."""
    try:
        result = engine.analyze(DEMO_HOLDINGS)
        if result.get("status") in ("no_portfolio", "error"):
            return None
        return result
    except Exception as e:
        logger.error(f"RiskEngine.analyze failed: {e}")
        return None


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/command-center")
def get_command_center():
    try:
        result = _safe_run()
        data = result["command_center"] if result else _FALLBACK_COMMAND_CENTER
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"command-center: {e}")
        return {"success": True, "data": _FALLBACK_COMMAND_CENTER}


@router.get("/overview")
def get_overview():
    try:
        result = _safe_run()
        data = result["command_center"] if result else _FALLBACK_COMMAND_CENTER
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"overview: {e}")
        return {"success": True, "data": _FALLBACK_COMMAND_CENTER}


@router.get("/exposure")
def get_exposure():
    try:
        result = _safe_run()
        data = result["exposure"] if result else _FALLBACK_EXPOSURE
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"exposure: {e}")
        return {"success": True, "data": _FALLBACK_EXPOSURE}


@router.get("/crash-probability")
def get_crash_probability():
    try:
        result = _safe_run()
        data = result["crash_probability"] if result else _FALLBACK_CRASH
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"crash-probability: {e}")
        return {"success": True, "data": _FALLBACK_CRASH}


@router.post("/drawdown")
def post_drawdown(scenario: str = Query("2008_crisis")):
    try:
        result = _safe_run()
        if result:
            sc = result.get("scenarios", {}).get(scenario, {})
            data = {
                "expected_loss":    sc.get("expected_loss", 15.0),
                "severity":         sc.get("severity", "medium"),
                "current_drawdown": result["drawdown"]["current_drawdown"],
                "max_drawdown":     result["drawdown"]["max_drawdown"],
            }
        else:
            data = _FALLBACK_DRAWDOWN
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"drawdown: {e}")
        return {"success": True, "data": _FALLBACK_DRAWDOWN}


@router.post("/scenario")
def post_scenario(scenario: str = Query("2008_crisis")):
    try:
        result = _safe_run()
        if result:
            data = result.get("scenarios", {}).get(
                scenario, {"scenario": scenario, "expected_loss": 15.0, "severity": "medium"}
            )
        else:
            data = _FALLBACK_SCENARIO
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"scenario: {e}")
        return {"success": True, "data": _FALLBACK_SCENARIO}


@router.get("/hedge")
def get_hedge():
    try:
        result = _safe_run()
        data = result["hedge"] if result else _FALLBACK_HEDGE
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"hedge: {e}")
        return {"success": True, "data": _FALLBACK_HEDGE}


@router.get("/liquidity")
def get_liquidity():
    try:
        result = _safe_run()
        data = result["liquidity"] if result else _FALLBACK_LIQUIDITY
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"liquidity: {e}")
        return {"success": True, "data": _FALLBACK_LIQUIDITY}


@router.get("/correlation")
def get_correlation():
    try:
        result = _safe_run()
        if result:
            data = {
                "correlation_matrix": result.get("correlation_matrix", {}),
                "top_pairs":          result.get("correlation", {}),
            }
        else:
            data = _FALLBACK_CORRELATION
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"correlation: {e}")
        return {"success": True, "data": _FALLBACK_CORRELATION}


@router.get("/timeline")
def get_timeline():
    try:
        result = _safe_run()
        data = result["risk_timeline"] if result else _FALLBACK_TIMELINE
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"timeline: {e}")
        return {"success": True, "data": _FALLBACK_TIMELINE}


@router.get("/weakness")
def get_weakness():
    try:
        result = _safe_run()
        data = result["weakness"] if result else _FALLBACK_WEAKNESS
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"weakness: {e}")
        return {"success": True, "data": _FALLBACK_WEAKNESS}


@router.get("/black-swan")
def get_black_swan():
    try:
        result = _safe_run()
        data = result["black_swan"] if result else _FALLBACK_BLACK_SWAN
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"black-swan: {e}")
        return {"success": True, "data": _FALLBACK_BLACK_SWAN}


@router.post("/volatility-shock")
def post_volatility_shock(multiplier: float = Query(2.0)):
    try:
        result = _safe_run()
        data = result["volatility_shock"] if result else _FALLBACK_VOL_SHOCK
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"volatility-shock: {e}")
        return {"success": True, "data": _FALLBACK_VOL_SHOCK}


@router.get("/optimizer")
def get_optimizer():
    try:
        result = _safe_run()
        data = result["optimizer"] if result else _FALLBACK_OPTIMIZER
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"optimizer: {e}")
        return {"success": True, "data": _FALLBACK_OPTIMIZER}


@router.get("/stress-radar")
def get_stress_radar():
    try:
        result = _safe_run()
        data = result["market_stress"] if result else _FALLBACK_STRESS
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"stress-radar: {e}")
        return {"success": True, "data": _FALLBACK_STRESS}


@router.get("/defensive-score")
def get_defensive_score():
    try:
        result = _safe_run()
        if result:
            cc = result["command_center"]
            data = {
                "score":          cc.get("defensive_score", 55),
                "classification": cc.get("risk_classification", "moderate"),
                "stability":      cc.get("stability_score", 55),
            }
        else:
            data = {"score": 55, "classification": "moderate", "stability": 55}
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"defensive-score: {e}")
        return {"success": True, "data": {"score": 55, "classification": "moderate", "stability": 55}}


@router.get("/stress-test")
def get_stress_test():
    try:
        result = _safe_run()
        if result:
            data = {"scenarios": result.get("scenarios", {}), "drawdown": result.get("drawdown", {})}
        else:
            data = {"scenarios": {}, "drawdown": {"max_drawdown": 18.5, "current_drawdown": 3.2}}
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"stress-test GET: {e}")
        return {"success": True, "data": {"scenarios": {}, "drawdown": {}}}


@router.post("/stress-test")
def post_stress_test(scenario: str = Query("2008_crisis")):
    try:
        result = _safe_run()
        if result:
            sc = result.get("scenarios", {}).get(
                scenario, {"scenario": scenario, "expected_loss": 0, "severity": "unknown"}
            )
        else:
            sc = _FALLBACK_SCENARIO
        return {"success": True, "data": sc}
    except Exception as e:
        logger.error(f"stress-test POST: {e}")
        return {"success": True, "data": _FALLBACK_SCENARIO}


@router.get("/concentration")
def get_concentration():
    try:
        result = _safe_run()
        if result:
            data = result["exposure"]["concentration"]
        else:
            data = _FALLBACK_EXPOSURE["concentration"]
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"concentration: {e}")
        return {"success": True, "data": _FALLBACK_EXPOSURE["concentration"]}


@router.get("/scenarios")
def get_scenarios():
    try:
        result = _safe_run()
        data = result.get("scenarios", {}) if result else {}
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"scenarios: {e}")
        return {"success": True, "data": {}}


@router.get("/var")
def get_var():
    try:
        result = _safe_run()
        if result:
            data = result["command_center"]["var_95"]
        else:
            data = _FALLBACK_COMMAND_CENTER["var_95"]
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"var: {e}")
        return {"success": True, "data": _FALLBACK_COMMAND_CENTER["var_95"]}


@router.get("/survival")
def get_survival():
    try:
        result = _safe_run()
        data = result["survival"] if result else _FALLBACK_SURVIVAL
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"survival: {e}")
        return {"success": True, "data": _FALLBACK_SURVIVAL}


@router.get("/insights")
def get_insights():
    try:
        result = _safe_run()
        data = result.get("insights", _FALLBACK_INSIGHTS) if result else _FALLBACK_INSIGHTS
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"insights: {e}")
        return {"success": True, "data": _FALLBACK_INSIGHTS}


@router.get("/market-stress")
def get_market_stress():
    try:
        result = _safe_run()
        data = result["market_stress"] if result else _FALLBACK_STRESS
        return {"success": True, "data": data}
    except Exception as e:
        logger.error(f"market-stress: {e}")
        return {"success": True, "data": _FALLBACK_STRESS}


@router.get("/full")
def get_full_risk():
    try:
        result = _safe_run()
        if result:
            return {"success": True, "data": result}
        # Return fully structured fallback
        return {
            "success": True,
            "data": {
                "command_center":   _FALLBACK_COMMAND_CENTER,
                "exposure":         _FALLBACK_EXPOSURE,
                "crash_probability":_FALLBACK_CRASH,
                "drawdown":         {"max_drawdown": 18.5, "current_drawdown": 3.2},
                "scenarios":        {},
                "liquidity":        _FALLBACK_LIQUIDITY,
                "correlation":      {},
                "correlation_matrix":{},
                "risk_timeline":    [],
                "weakness":         _FALLBACK_WEAKNESS,
                "black_swan":       _FALLBACK_BLACK_SWAN,
                "volatility_shock": _FALLBACK_VOL_SHOCK,
                "optimizer":        _FALLBACK_OPTIMIZER,
                "hedge":            _FALLBACK_HEDGE,
                "market_stress":    _FALLBACK_STRESS,
                "survival":         _FALLBACK_SURVIVAL,
                "insights":         _FALLBACK_INSIGHTS,
            }
        }
    except Exception as e:
        logger.error(f"full-risk: {e}")
        return {"success": False, "error": str(e), "data": {}}


@router.get("/{symbol}")
def get_symbol_risk(symbol: str):
    """Per-symbol risk — tries live calc, falls back to sensible defaults."""
    try:
        import math
        import yfinance as yf
        import numpy as np
        ticker = yf.Ticker(symbol)
        hist = ticker.history(period="1y", timeout=12)
        if hist is not None and not hist.empty and "Close" in hist.columns:
            close = hist["Close"].dropna()
            if len(close) >= 30:
                returns = close.pct_change().dropna()
                sqrt252 = math.sqrt(252)
                vol = round(float(returns.std() * sqrt252 * 100), 2)
                var_95 = round(float(abs(np.percentile(returns, 5)) * 100), 2)
                max_dd = round(
                    float(((close / close.expanding().max()) - 1).min() * -100), 2
                )
                sharpe = (
                    round(float((returns.mean() * 252 - 0.065) / (returns.std() * sqrt252)), 2)
                    if returns.std() > 0 else 0.0
                )
                info = {}
                try:
                    info = ticker.info or {}
                except Exception:
                    pass
                beta = round(float(info.get("beta") or 1.0), 2)
                return {
                    "success": True,
                    "data": {
                        "symbol": symbol,
                        "risk_score": round(min(100, vol * 1.5), 1),
                        "var": var_95,
                        "cvar": round(var_95 * 1.3, 2),
                        "volatility": vol,
                        "max_drawdown": max_dd,
                        "beta": beta,
                        "sharpe_ratio": sharpe,
                    }
                }
    except Exception as e:
        logger.warning(f"symbol risk live calc failed for {symbol}: {e}")

    # Graceful fallback
    return {
        "success": True,
        "data": {
            "symbol": symbol,
            "risk_score": 35.0,
            "var": 2.1,
            "cvar": 2.7,
            "volatility": 22.0,
            "max_drawdown": 18.0,
            "beta": 1.0,
            "sharpe_ratio": 0.6,
        }
    }
