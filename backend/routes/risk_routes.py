from fastapi import APIRouter, HTTPException, Query
import logging
import numpy as np
import yfinance as yf
from backend.services.portfolio_risk_engine import PortfolioRiskEngine

logger = logging.getLogger("RiskRoutes")
router = APIRouter(prefix="/risk", tags=["Risk"])
engine = PortfolioRiskEngine()

DEFAULT_HOLDINGS = [
    {"symbol": "RELIANCE.NS", "quantity": 10, "avg_price": 2500, "sector": "Energy"},
    {"symbol": "TCS.NS", "quantity": 5, "avg_price": 3500, "sector": "Technology"},
    {"symbol": "HDFCBANK.NS", "quantity": 15, "avg_price": 1600, "sector": "Financial"},
    {"symbol": "INFY.NS", "quantity": 8, "avg_price": 1450, "sector": "Technology"},
    {"symbol": "ICICIBANK.NS", "quantity": 12, "avg_price": 1100, "sector": "Financial"},
    {"symbol": "ITC.NS", "quantity": 20, "avg_price": 400, "sector": "Consumer"},
]


def get_holdings():
    return DEFAULT_HOLDINGS


def safe_analyze():
    result = engine.analyze_portfolio(get_holdings())
    if "error" in result:
        raise HTTPException(status_code=503, detail=result["error"])
    return result


@router.get("/command-center")
def get_command_center():
    try:
        result = safe_analyze()
        return {"success": True, "data": result["command_center"]}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Command center failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/exposure")
def get_exposure():
    try:
        result = safe_analyze()
        return {"success": True, "data": result["exposure"]}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Exposure failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/crash-probability")
def get_crash_probability():
    try:
        result = safe_analyze()
        return {"success": True, "data": result["crash_probability"]}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Crash probability failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/drawdown")
def post_drawdown(scenario: str = Query("2008_crisis")):
    try:
        result = safe_analyze()
        scenarios = result.get("scenarios", {})
        sc = scenarios.get(scenario, {"scenario": scenario, "expected_loss": 15, "severity": "medium"})
        return {"success": True, "data": {**sc, "current_drawdown": result["drawdown"]["current_drawdown"], "max_drawdown": result["drawdown"]["max_drawdown"]}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Drawdown failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/scenario")
def post_scenario(scenario: str = Query("2008_crisis")):
    try:
        result = safe_analyze()
        sc = result.get("scenarios", {}).get(scenario, {"scenario": scenario, "expected_loss": 15, "severity": "medium"})
        return {"success": True, "data": sc}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Scenario failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/hedge")
def get_hedge():
    try:
        result = safe_analyze()
        return {"success": True, "data": result["hedge"]}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Hedge failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/liquidity")
def get_liquidity():
    try:
        result = safe_analyze()
        return {"success": True, "data": result["liquidity"]}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Liquidity failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/correlation")
def get_correlation():
    try:
        result = safe_analyze()
        return {"success": True, "data": {"correlation_matrix": result["correlation_matrix"], "top_pairs": result["correlation"]}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Correlation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/timeline")
def get_timeline():
    try:
        result = safe_analyze()
        return {"success": True, "data": result["risk_timeline"]}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Timeline failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/weakness")
def get_weakness():
    try:
        result = safe_analyze()
        return {"success": True, "data": result["weakness"]}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Weakness failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/black-swan")
def get_black_swan():
    try:
        result = safe_analyze()
        return {"success": True, "data": result["black_swan"]}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Black swan failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/volatility-shock")
def post_volatility_shock(multiplier: float = Query(2.0)):
    try:
        holdings = get_holdings()
        symbols = [h["symbol"] for h in holdings]
        prices = engine.fetch_historical_data(symbols)
        returns = engine.compute_returns(prices)
        quantities = [h.get("quantity", 0) for h in holdings]
        prices_list = [h.get("current_price", h.get("avg_price", 0)) for h in holdings]
        values = [q * p for q, p in zip(quantities, prices_list)]
        total = sum(values) or 1
        weights = [v / total for v in values]
        weights_arr = np.array(weights)
        weights_aligned = np.zeros(prices.shape[1])
        for i, sym in enumerate(symbols):
            if sym in prices.columns:
                idx = list(prices.columns).index(sym)
                weights_aligned[idx] = weights_arr[i]
        if sum(weights_aligned) == 0:
            weights_aligned = np.ones(prices.shape[1]) / prices.shape[1]
        weights_aligned = weights_aligned / sum(weights_aligned)
        result = engine.volatility_shock(returns, weights_aligned, multiplier)
        return {"success": True, "data": result}
    except Exception as e:
        logger.error(f"Volatility shock failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/optimizer")
def get_optimizer():
    try:
        result = safe_analyze()
        return {"success": True, "data": result["optimizer"]}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Optimizer failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/stress-radar")
def get_stress_radar():
    try:
        result = safe_analyze()
        return {"success": True, "data": result["market_stress"]}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Stress radar failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/defensive-score")
def get_defensive_score():
    try:
        result = safe_analyze()
        cc = result["command_center"]
        return {"success": True, "data": {"score": cc["defensive_score"], "classification": cc["risk_classification"], "stability": cc["stability_score"]}}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Defensive score failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/survival")
def get_survival():
    try:
        result = safe_analyze()
        return {"success": True, "data": result["survival"]}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Survival failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{symbol}")
def get_risk(symbol: str):
    try:
        ticker = yf.Ticker(symbol)
        hist = ticker.history(period="1y")
        if hist.empty:
            raise HTTPException(status_code=404, detail=f"No data for {symbol}")
        close = hist["Close"]
        returns = close.pct_change().dropna()
        sqrt252 = np.sqrt(252)
        volatility = round(float(returns.std() * sqrt252 * 100), 2)
        var_95 = round(float(abs(np.percentile(returns, 5)) * 100), 2)
        max_dd = round(float(((close / close.expanding().max()) - 1).min() * -100), 2)
        sharpe = round(float((returns.mean() * 252 - 0.07) / (returns.std() * sqrt252)), 2) if returns.std() > 0 else 0
        info = ticker.info or {}
        beta = round(float(info.get("beta", 0)), 2)
        return {
            "success": True,
            "data": {
                "symbol": symbol,
                "risk_score": round(min(100, volatility * 1.5), 1),
                "var": var_95,
                "cvar": round(var_95 * 1.3, 2),
                "volatility": volatility,
                "max_drawdown": max_dd,
                "beta": beta,
                "sharpe_ratio": sharpe,
            }
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Risk calc failed for {symbol}: {e}")
        raise HTTPException(status_code=500, detail=str(e))
