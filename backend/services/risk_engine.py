import numpy as np
import pandas as pd
import yfinance as yf
import logging
from typing import Dict, List, Optional, Tuple
from time import time
from scipy.stats import norm
from scipy.optimize import minimize
from functools import lru_cache
from database.db import db

logger = logging.getLogger("RiskEngine")

INDIAN_SUFFIX = ".NS"
BENCHMARK = "^NSEI"
RISK_FREE_RATE = 0.065
CACHE_TTL = 300

_cache: Dict[str, Tuple[float, pd.DataFrame]] = {}
_sector_cache: Dict[str, str] = {}
_liquidity_cache: Dict[str, Tuple[float, Dict]] = {}

SECTOR_MAP = {
    "RELIANCE": "Energy", "TCS": "Technology", "INFY": "Technology",
    "WIPRO": "Technology", "HCLTECH": "Technology", "TECHM": "Technology",
    "HDFCBANK": "Financial Services", "ICICIBANK": "Financial Services",
    "SBIN": "Financial Services", "AXISBANK": "Financial Services",
    "KOTAKBANK": "Financial Services", "YESBANK": "Financial Services",
    "ITC": "FMCG", "HINDUNILVR": "FMCG", "NESTLEIND": "FMCG",
    "BRITANNIA": "FMCG", "DABUR": "FMCG", "MARICO": "FMCG",
    "LT": "Construction", "ULTRACEMCO": "Construction", "ADANIPORTS": "Infrastructure",
    "NTPC": "Energy", "POWERGRID": "Energy", "ADANIGREEN": "Energy",
    "TATAMOTORS": "Automobile", "M&M": "Automobile", "MARUTI": "Automobile",
    "BAJAJ-AUTO": "Automobile", "EICHERMOT": "Automobile",
    "SUNPHARMA": "Pharma", "DRREDDY": "Pharma", "CIPLA": "Pharma",
    "DIVISLAB": "Pharma", "APOLLOHOSP": "Healthcare",
    "BHARTIARTL": "Telecom", "RELIANCE": "Telecom",
    "TATASTEEL": "Metals", "JSWSTEEL": "Metals", "HINDALCO": "Metals",
    "COALINDIA": "Metals", "VEDL": "Metals",
    "BAJFINANCE": "Financial Services", "BAJAJFINSV": "Financial Services",
}


def _normalize_symbol(symbol: str) -> str:
    s = symbol.strip().upper()
    if s.startswith("^"):
        return s
    if s.endswith(".NS") or s.endswith(".BO"):
        return s
    return s + INDIAN_SUFFIX


def _get_sector(symbol: str) -> str:
    base = symbol.replace(".NS", "").replace(".BO", "")
    if base in SECTOR_MAP:
        return SECTOR_MAP[base]
    if symbol in _sector_cache:
        return _sector_cache[symbol]
    try:
        t = yf.Ticker(symbol)
        info = t.info or {}
        sector = info.get("sector", "Unknown")
        _sector_cache[symbol] = sector
        return sector
    except Exception:
        return "Unknown"


def _fetch_prices(symbols: List[str], period: str = "1y") -> Optional[pd.DataFrame]:
    cache_key = f"{sorted(symbols)}|{period}"
    now = time()
    if cache_key in _cache and (now - _cache[cache_key][0]) < CACHE_TTL:
        return _cache[cache_key][1]
    try:
        valid = [s for s in symbols if s and isinstance(s, str) and s.strip()]
        if not valid:
            raise ValueError("No valid symbols provided")
        tickers = list(dict.fromkeys(valid + [BENCHMARK]))
        data = yf.download(tickers, period=period, interval="1d", auto_adjust=True, progress=False, timeout=15)
        if data is None or data.empty:
            raise ValueError("Empty response from yfinance")
        if isinstance(data.columns, pd.MultiIndex):
            close = data["Close"]
        else:
            close = data
        close = close.dropna(axis=1, how="all")
        if close.empty:
            raise ValueError("All symbols returned empty data")
        close = close.ffill().bfill()
        if close.empty:
            raise ValueError("After filling, all data is empty")
        _cache[cache_key] = (now, close)
        return close
    except Exception as e:
        logger.warning(f"fetch_prices failed for {symbols}: {e}")
        return None


def _compute_returns(prices: pd.DataFrame) -> pd.DataFrame:
    r = np.log(prices / prices.shift(1))
    return r.dropna()


def _to_native(val):
    if isinstance(val, (np.integer,)):
        return int(val)
    if isinstance(val, (np.floating,)):
        return float(val)
    if isinstance(val, np.ndarray):
        return val.tolist()
    if isinstance(val, (np.bool_,)):
        return bool(val)
    return val


class RiskEngine:
    def __init__(self):
        self._last_analysis: Optional[Dict] = None

    def analyze(self, holdings: List[Dict]) -> Dict:
        if not holdings:
            return {"status": "no_portfolio", "message": "Upload portfolio to activate AI Risk Intelligence"}
        result = self._compute_analysis(holdings)
        self._last_analysis = result
        return result

    def analyze_from_db(self, user_id: int) -> Dict:
        try:
            portfolios = db.fetch_all("SELECT id, total_value FROM portfolios WHERE user_id = ?", (user_id,))
            if not portfolios:
                return {"status": "no_portfolio", "message": "Upload portfolio to activate AI Risk Intelligence"}
            pid = portfolios[0]["id"]
            rows = db.fetch_all("SELECT symbol, quantity, avg_price, sector FROM portfolio_holdings WHERE portfolio_id = ?", (pid,))
            if not rows:
                return {"status": "no_portfolio", "message": "Upload portfolio to activate AI Risk Intelligence"}
            holdings = []
            for r in rows:
                holdings.append({
                    "symbol": r["symbol"],
                    "quantity": float(r["quantity"] or 0),
                    "avg_price": float(r["avg_price"] or 0),
                    "sector": r["sector"] or "",
                })
            if not holdings:
                return {"status": "no_portfolio", "message": "Upload portfolio to activate AI Risk Intelligence"}
            return self._compute_analysis(holdings)
        except Exception as e:
            logger.error(f"analyze_from_db failed: {e}")
            return {"status": "error", "message": f"Database error: {str(e)}"}

    def _compute_analysis(self, holdings: List[Dict]) -> Dict:
        symbols = []
        for h in holdings:
            sym = _normalize_symbol(h.get("symbol", ""))
            symbols.append(sym)

        quantities = np.array([max(0, h.get("quantity", 0)) for h in holdings])
        prices_list = np.array([max(0, h.get("current_price", h.get("avg_price", 0))) for h in holdings])
        values = quantities * prices_list
        total_value = float(np.sum(values))
        if total_value <= 0:
            return {"status": "no_portfolio", "message": "Portfolio has zero value"}

        weights = values / total_value

        prices = _fetch_prices(symbols)
        if prices is None:
            return {"status": "error", "message": "Cannot fetch market data - yfinance unavailable"}

        returns = _compute_returns(prices)
        if returns.empty or returns.shape[1] < 1:
            return {"status": "error", "message": "Insufficient return data"}

        n_cols = returns.shape[1]
        w_aligned = np.zeros(n_cols)
        for i, sym in enumerate(symbols):
            if sym in prices.columns:
                idx = list(prices.columns).index(sym)
                if idx < n_cols and i < len(weights):
                    w_aligned[idx] = weights[i]

        w_sum = np.sum(w_aligned)
        if w_sum <= 0:
            w_aligned = np.ones(n_cols) / n_cols
        else:
            w_aligned = w_aligned / w_sum

        w_aligned = w_aligned[:n_cols]
        if len(w_aligned) < n_cols:
            w_aligned = np.pad(w_aligned, (0, n_cols - len(w_aligned)))
        w_aligned = w_aligned / (np.sum(w_aligned) + 1e-10)

        vol = self._annualized_vol(returns, w_aligned)
        beta = self._portfolio_beta(returns, w_aligned)
        var_data = self._value_at_risk(returns, w_aligned)
        dd_data = self._max_drawdown(returns, w_aligned)
        sharpe = self._sharpe_ratio(returns, w_aligned)
        sortino = self._sortino_ratio(returns, w_aligned)
        downside = self._downside_deviation(returns, w_aligned)

        corr_matrix = returns.drop(columns=[BENCHMARK], errors="ignore")
        corr = corr_matrix.corr() if not corr_matrix.empty else pd.DataFrame()

        sector_exp = self._sector_exposure(symbols, weights)
        conc = self._concentration(weights)
        liq = self._liquidity_analysis(symbols)
        crash = self._crash_probability(returns)
        bs = self._black_swan(returns)
        surv = self._survival_probability(returns, w_aligned)
        timeline = self._risk_timeline(returns, w_aligned)

        stock_ret_cols = returns.drop(columns=[BENCHMARK], errors="ignore")
        frontier = self._efficient_frontier(stock_ret_cols, symbols)

        vol_shock = self._volatility_shock(returns, w_aligned)
        hist_ret = returns.values.flatten()
        hist_ret = hist_ret[~np.isnan(hist_ret)]

        scenarios = {}
        for s in ["2008_crisis", "covid_crash", "rate_hike", "oil_shock", "war_event", "nifty_crash", "banking_collapse"]:
            scenarios[s] = self._stress_scenario(hist_ret, w_aligned, s)

        metrics = {
            "volatility": vol, "beta": beta, "sharpe": sharpe,
            "max_drawdown": dd_data["max_drawdown"],
            "concentration_hhi": conc["hhi"], "liquidity": liq["portfolio_liquidity"],
        }
        defensive = self._defensive_score(metrics)

        corr_pairs = {}
        if not corr.empty:
            for c1 in corr.columns:
                for c2 in corr.columns:
                    if c1 < c2:
                        v = corr.loc[c1, c2]
                        if not (np.isnan(v) or np.isinf(v)):
                            corr_pairs[f"{c1}|{c2}"] = _to_native(round(float(v), 3))

        hedge = self._hedge_recommendations(metrics, sector_exp, symbols)
        weaknesses = self._detect_weaknesses(metrics, sector_exp, conc)
        stress = self._market_stress(returns)
        scenarios_list = [v for v in scenarios.values() if isinstance(v, dict)]
        insights = self._generate_insights(vol, beta, var_data, dd_data, sharpe, crash, sector_exp, conc, corr_pairs, defensive, scenarios_list)

        cmd = self._build_command_center(vol, defensive, beta, var_data, dd_data, sharpe, sortino, downside, total_value)

        return {
            "status": "ok",
            "command_center": cmd,
            "exposure": {
                "sector_exposure": {k: _to_native(v) for k, v in sector_exp.items()},
                "concentration": {k: _to_native(v) for k, v in conc.items()},
                "holdings": [{**h, "weight": _to_native(round(float(w) * 100, 1))} for h, w in zip(holdings, weights)],
            },
            "crash_probability": {k: _to_native(v) for k, v in crash.items()},
            "drawdown": {k: _to_native(v) for k, v in dd_data.items()},
            "scenarios": {k: {kk: _to_native(vv) for kk, vv in v.items()} for k, v in scenarios.items()},
            "liquidity": {
                "holdings": {k: {kk: _to_native(vv) for kk, vv in v.items()} for k, v in liq["holdings"].items()},
                "portfolio_liquidity": _to_native(liq["portfolio_liquidity"]),
            },
            "correlation": dict(sorted(corr_pairs.items(), key=lambda x: -abs(x[1]))[:20]),
            "correlation_matrix": {c: {c2: _to_native(round(float(corr.loc[c, c2]), 3)) for c2 in corr.columns} for c in corr.columns} if not corr.empty else {},
            "risk_timeline": [{k: _to_native(v) for k, v in pt.items()} for pt in timeline[-50:]],
            "weakness": weaknesses,
            "black_swan": {k: _to_native(v) for k, v in bs.items()},
            "volatility_shock": {k: _to_native(v) for k, v in vol_shock.items()},
            "optimizer": {
                "sharpe": {k: _to_native(v) if not isinstance(v, dict) else {kk: _to_native(vv) for kk, vv in v.items()} for k, v in frontier.get("sharpe", {}).items()} if frontier.get("sharpe") else None,
                "min_var": {k: _to_native(v) if not isinstance(v, dict) else {kk: _to_native(vv) for kk, vv in v.items()} for k, v in frontier.get("min_var", {}).items()} if frontier.get("min_var") else None,
            },
            "hedge": hedge,
            "market_stress": {k: _to_native(v) for k, v in stress.items()},
            "survival": {k: _to_native(v) for k, v in surv.items()},
            "insights": insights,
        }

    def _build_command_center(self, vol, defensive, beta, var_data, dd_data, sharpe, sortino, downside, total_value):
        var_95 = var_data.get("historical", 0)
        return {
            "volatility": _to_native(round(vol * 100, 1)),
            "defensive_score": _to_native(defensive),
            "beta": _to_native(round(beta, 2)),
            "var_95": {k: _to_native(round(v, 2)) for k, v in var_data.items()},
            "max_drawdown": _to_native(dd_data["max_drawdown"]),
            "current_drawdown": _to_native(dd_data["current_drawdown"]),
            "sharpe_ratio": _to_native(round(sharpe, 2)),
            "sortino_ratio": _to_native(round(sortino, 2)),
            "downside_deviation": _to_native(round(downside * 100, 2)),
            "total_value": _to_native(round(total_value, 2)),
            "risk_classification": "defensive" if defensive >= 70 else "moderate" if defensive >= 40 else "aggressive",
            "stability_score": _to_native(defensive),
        }

    def _annualized_vol(self, returns: pd.DataFrame, weights: np.ndarray) -> float:
        try:
            w_len = min(len(weights), returns.shape[1])
            w = weights[:w_len] / (np.sum(weights[:w_len]) + 1e-10)
            cov = returns.iloc[:, :w_len].cov() * 252
            port_var = w.T @ cov.values @ w
            return float(np.sqrt(max(port_var, 1e-10)))
        except Exception as e:
            logger.warning(f"annualized_vol failed: {e}")
            return 0.0

    def _portfolio_beta(self, returns: pd.DataFrame, weights: np.ndarray, market_col: str = BENCHMARK) -> float:
        try:
            if market_col not in returns.columns:
                return 0.0
            market = returns[market_col]
            non_market = returns.drop(columns=[market_col])
            w = weights[:non_market.shape[1]]
            if len(w) == 0:
                return 0.0
            w = w / np.sum(w)
            port_ret = non_market.values @ w
            if len(port_ret) < 2:
                return 0.0
            cov = np.cov(port_ret, market.values)
            if cov[1, 1] == 0 or np.isnan(cov[1, 1]):
                return 1.0
            beta_val = cov[0, 1] / cov[1, 1]
            return float(beta_val) if not np.isnan(beta_val) else 1.0
        except Exception as e:
            logger.warning(f"beta failed: {e}")
            return 1.0

    def _value_at_risk(self, returns: pd.DataFrame, weights: np.ndarray, confidence: float = 0.95) -> Dict:
        try:
            w = weights[:returns.shape[1]]
            w = w / np.sum(w)
            port_ret = returns.values @ w
            port_ret = port_ret[~np.isnan(port_ret)]
            if len(port_ret) < 20:
                return {"historical": 0, "parametric": 0, "cvar": 0}
            hist_var = float(np.percentile(port_ret, (1 - confidence) * 100))
            mu = float(np.mean(port_ret))
            sigma = float(np.std(port_ret))
            param_var = float(mu + sigma * norm.ppf(1 - confidence))
            cvar_val = float(np.mean(port_ret[port_ret <= hist_var])) if np.any(port_ret <= hist_var) else hist_var
            return {
                "historical": round(abs(hist_var) * 100, 2),
                "parametric": round(abs(param_var) * 100, 2),
                "cvar": round(abs(cvar_val) * 100, 2),
            }
        except Exception as e:
            logger.warning(f"VaR failed: {e}")
            return {"historical": 0, "parametric": 0, "cvar": 0}

    def _max_drawdown(self, returns: pd.DataFrame, weights: np.ndarray) -> Dict:
        try:
            w = weights[:returns.shape[1]]
            w = w / np.sum(w)
            port_ret = returns.values @ w
            cum_ret = np.cumprod(1 + port_ret)
            rolling_max = np.maximum.accumulate(cum_ret)
            drawdowns = (cum_ret - rolling_max) / rolling_max
            max_dd = float(np.min(drawdowns))
            current_dd = float(drawdowns[-1]) if len(drawdowns) > 0 else 0
            if np.isnan(max_dd):
                max_dd = 0
            if np.isnan(current_dd):
                current_dd = 0
            return {"max_drawdown": round(abs(max_dd) * 100, 2), "current_drawdown": round(abs(current_dd) * 100, 2)}
        except Exception as e:
            logger.warning(f"max_drawdown failed: {e}")
            return {"max_drawdown": 0, "current_drawdown": 0}

    def _sharpe_ratio(self, returns: pd.DataFrame, weights: np.ndarray) -> float:
        try:
            w = weights[:returns.shape[1]]
            w = w / np.sum(w)
            port_ret = returns.values @ w
            port_ret = port_ret[~np.isnan(port_ret)]
            if len(port_ret) < 2:
                return 0.0
            excess = float(np.mean(port_ret) * 252 - RISK_FREE_RATE)
            vol = float(np.std(port_ret) * np.sqrt(252))
            return excess / vol if vol > 0 else 0.0
        except Exception:
            return 0.0

    def _downside_deviation(self, returns: pd.DataFrame, weights: np.ndarray, target: float = 0.0) -> float:
        try:
            w = weights[:returns.shape[1]]
            w = w / np.sum(w)
            port_ret = returns.values @ w
            port_ret = port_ret[~np.isnan(port_ret)]
            downside = port_ret[port_ret < target] - target
            if len(downside) == 0:
                return 0.0
            return float(np.sqrt(np.sum(downside ** 2) / len(port_ret)) * np.sqrt(252))
        except Exception:
            return 0.0

    def _sortino_ratio(self, returns: pd.DataFrame, weights: np.ndarray) -> float:
        try:
            w = weights[:returns.shape[1]]
            w = w / np.sum(w)
            port_ret = returns.values @ w
            port_ret = port_ret[~np.isnan(port_ret)]
            excess = float(np.mean(port_ret) * 252 - RISK_FREE_RATE)
            dd = self._downside_deviation(returns, weights)
            return excess / dd if dd > 0 else 0.0
        except Exception:
            return 0.0

    def _sector_exposure(self, symbols: List[str], weights: np.ndarray) -> Dict[str, float]:
        sectors = {}
        for i, sym in enumerate(symbols):
            sector = _get_sector(sym)
            w = float(weights[i]) if i < len(weights) else 0
            sectors[sector] = sectors.get(sector, 0) + w
        return {k: round(v * 100, 1) for k, v in sorted(sectors.items(), key=lambda x: -x[1])}

    def _concentration(self, weights: np.ndarray) -> Dict:
        w = weights / (np.sum(weights) + 1e-10)
        hhi = float(np.sum(w ** 2))
        sorted_w = np.sort(w)[::-1]
        return {
            "hhi": round(hhi * 100, 1),
            "top_holding": round(float(sorted_w[0]) * 100, 1),
            "top3": round(float(np.sum(sorted_w[:3])) * 100, 1),
            "effective_n": round(1 / hhi, 1) if hhi > 0 else 1,
        }

    def _liquidity_analysis(self, symbols: List[str]) -> Dict:
        results = {}
        for sym in symbols:
            if sym in _liquidity_cache and (time() - _liquidity_cache[sym][0]) < CACHE_TTL:
                results[sym] = _liquidity_cache[sym][1]
                continue
            try:
                t = yf.Ticker(sym)
                hist = t.history(period="1mo", timeout=10)
                if hist is not None and not hist.empty and "Volume" in hist.columns:
                    avg_vol = float(hist["Volume"].mean())
                    avg_close = float(hist["Close"].mean())
                    turnover = avg_vol * avg_close / 1e7
                    liq_data = {
                        "avg_volume": int(avg_vol),
                        "avg_traded_value_cr": round(turnover, 2),
                        "liquidity_score": min(100, max(0, int(turnover * 5))),
                    }
                else:
                    liq_data = {"avg_volume": 0, "avg_traded_value_cr": 0, "liquidity_score": 50}
                results[sym] = liq_data
                _liquidity_cache[sym] = (time(), liq_data)
            except Exception:
                results[sym] = {"avg_volume": 0, "avg_traded_value_cr": 0, "liquidity_score": 50}
        scores = [r["liquidity_score"] for r in results.values()]
        avg = float(np.mean(scores)) if scores else 50
        return {"holdings": results, "portfolio_liquidity": round(avg, 1)}

    def _crash_probability(self, returns: pd.DataFrame) -> Dict:
        try:
            hist = returns.values.flatten()
            hist = hist[~np.isnan(hist)]
            if len(hist) < 50:
                return {"7d": 5, "30d": 15, "tail_risk": 5, "vol_ratio": 1}
            recent_vol = float(np.std(hist[-20:]) * np.sqrt(252) * 100) if len(hist) >= 20 else 0
            long_vol = float(np.std(hist) * np.sqrt(252) * 100)
            vol_ratio = recent_vol / long_vol if long_vol > 0 else 1
            threshold = float(np.percentile(hist, 5))
            tail_prob = float(np.sum(hist < threshold) / len(hist))
            crash_7d = min(95, max(1, round(vol_ratio * tail_prob * 100 * 1.5)))
            crash_30d = min(95, max(1, round(crash_7d * 2.5)))
            tail_risk = min(95, max(1, round(tail_prob * 100 * 3)))
            return {"7d": crash_7d, "30d": crash_30d, "tail_risk": tail_risk, "vol_ratio": round(vol_ratio, 2)}
        except Exception as e:
            logger.warning(f"crash_probability failed: {e}")
            return {"7d": 5, "30d": 15, "tail_risk": 5, "vol_ratio": 1}

    def _stress_scenario(self, hist: np.ndarray, weights: np.ndarray, scenario: str) -> Dict:
        scenarios_map = {
            "2008_crisis": {"name": "2008 Financial Crisis", "mult": -2.5},
            "covid_crash": {"name": "COVID-19 Crash", "mult": -2.0},
            "rate_hike": {"name": "Interest Rate Hike", "mult": -1.2},
            "oil_shock": {"name": "Oil Price Shock", "mult": -1.5},
            "war_event": {"name": "Geopolitical War", "mult": -1.8},
            "nifty_crash": {"name": "NIFTY Crash -10%", "mult": -2.2},
            "banking_collapse": {"name": "Banking Sector Collapse", "mult": -2.8},
        }
        cfg = scenarios_map.get(scenario, {"name": scenario, "mult": -1.5})
        if len(hist) < 5:
            return {"scenario": cfg["name"], "expected_loss": 5, "severity": "low"}
        avg = float(np.mean(hist))
        std = float(np.std(hist))
        loss = abs(avg + cfg["mult"] * std) * 100
        if np.isnan(loss) or np.isinf(loss):
            loss = 5
        return {
            "scenario": cfg["name"],
            "expected_loss": round(loss, 1),
            "severity": "high" if loss > 20 else "medium" if loss > 10 else "low",
        }

    def _efficient_frontier(self, returns: pd.DataFrame, symbols: List[str]) -> Dict:
        try:
            if returns.empty or returns.shape[1] < 2:
                return {"sharpe": None, "min_var": None}
            mean_ret = returns.mean() * 252
            cov = returns.cov() * 252
            n = returns.shape[1]

            def neg_sharpe(w):
                r = mean_ret.values @ w
                v = float(np.sqrt(w.T @ cov.values @ w))
                return -(r - RISK_FREE_RATE) / v if v > 0 else 0

            def port_vol(w):
                return float(np.sqrt(w.T @ cov.values @ w))

            cons = {"type": "eq", "fun": lambda w: np.sum(w) - 1}
            bounds = [(0, 1) for _ in range(n)]
            init = np.array([1 / n] * n)

            opt_s = minimize(neg_sharpe, init, method="SLSQP", bounds=bounds, constraints=cons, options={"maxiter": 1000})
            opt_m = minimize(port_vol, init, method="SLSQP", bounds=bounds, constraints=cons, options={"maxiter": 1000})

            sw = opt_s.x if opt_s.success else init
            mw = opt_m.x if opt_m.success else init

            sr = float(mean_ret.values @ sw)
            sv = float(np.sqrt(sw.T @ cov.values @ sw))
            mr_ = float(mean_ret.values @ mw)
            mv_ = port_vol(mw)

            return {
                "sharpe": {
                    "weights": {symbols[i] if i < len(symbols) else str(i): round(float(sw[i]) * 100, 1) for i in range(n)},
                    "return": round(sr * 100, 1),
                    "volatility": round(sv * 100, 1),
                    "sharpe": round((sr - RISK_FREE_RATE) / sv, 2) if sv > 0 else 0,
                },
                "min_var": {
                    "weights": {symbols[i] if i < len(symbols) else str(i): round(float(mw[i]) * 100, 1) for i in range(n)},
                    "return": round(mr_ * 100, 1),
                    "volatility": round(mv_ * 100, 1),
                },
            }
        except Exception as e:
            logger.warning(f"efficient_frontier failed: {e}")
            return {"sharpe": None, "min_var": None}

    def _black_swan(self, returns: pd.DataFrame) -> Dict:
        try:
            hist = returns.values.flatten()
            hist = hist[~np.isnan(hist)]
            if len(hist) < 100:
                return {"tail_risk": 5, "max_loss_1y": 0, "extreme_probability": 0, "threshold_1pct": 0}
            t1 = float(np.percentile(hist, 1))
            t5 = float(np.percentile(hist, 5))
            tail_ev = int(np.sum(hist < t5))
            ext_ev = int(np.sum(hist < t1))
            return {
                "tail_risk": round(tail_ev / len(hist) * 100, 1),
                "max_loss_1y": round(abs(float(np.min(hist))) * 100, 1),
                "extreme_probability": round(ext_ev / len(hist) * 100, 1),
                "threshold_1pct": round(abs(t1) * 100, 1),
            }
        except Exception as e:
            logger.warning(f"black_swan failed: {e}")
            return {"tail_risk": 5, "max_loss_1y": 0, "extreme_probability": 0, "threshold_1pct": 0}

    def _survival_probability(self, returns: pd.DataFrame, weights: np.ndarray, periods: int = 252) -> Dict:
        try:
            w = weights[:returns.shape[1]]
            w = w / np.sum(w)
            port_ret = returns.values @ w
            port_ret = port_ret[~np.isnan(port_ret)]
            mu = float(np.mean(port_ret))
            sigma = float(np.std(port_ret))
            if sigma == 0 or len(port_ret) < 20:
                return {"recession": 50, "crash": 50, "bear_market": 50, "liquidity_freeze": 50}
            np.random.seed(42)
            n_sim = 1000

            def simulate(shock: float, vol_mult: float) -> float:
                surv = 0
                for _ in range(n_sim):
                    cum = 0
                    for _ in range(periods):
                        cum += float(np.random.normal(mu + shock / periods, sigma * vol_mult))
                    if cum > -0.5:
                        surv += 1
                return surv / n_sim * 100

            return {
                "recession": round(simulate(-0.3, 1.5), 1),
                "crash": round(simulate(-0.4, 2.0), 1),
                "bear_market": round(simulate(-0.2, 1.3), 1),
                "liquidity_freeze": round(simulate(-0.15, 1.2), 1),
            }
        except Exception as e:
            logger.warning(f"survival failed: {e}")
            return {"recession": 50, "crash": 50, "bear_market": 50, "liquidity_freeze": 50}

    def _risk_timeline(self, returns: pd.DataFrame, weights: np.ndarray, window: int = 60) -> List[Dict]:
        try:
            w = weights[:returns.shape[1]]
            w = w / np.sum(w)
            port_ret = returns.values @ w
            port_series = pd.Series(port_ret, index=returns.index[:len(port_ret)])
            timeline = []
            for i in range(window, len(port_series)):
                chunk = port_series.iloc[i - window:i]
                chunk = chunk.dropna()
                if len(chunk) < 2:
                    continue
                vol = round(float(chunk.std() * np.sqrt(252) * 100), 1)
                cum = (1 + port_series.iloc[:i]).cumprod()
                peak = cum.expanding().max()
                dd_series = (cum - peak) / peak
                dd_val = round(abs(float(dd_series.iloc[-1])) * 100, 1) if len(dd_series) > 0 else 0
                timeline.append({"date": str(returns.index[i].date()), "volatility": vol, "drawdown": dd_val})
            return timeline[::5]
        except Exception as e:
            logger.warning(f"risk_timeline failed: {e}")
            return []

    def _volatility_shock(self, returns: pd.DataFrame, weights: np.ndarray, multiplier: float = 2.0) -> Dict:
        try:
            w = weights[:returns.shape[1]]
            w = w / np.sum(w)
            port_ret = returns.values @ w
            port_ret = port_ret[~np.isnan(port_ret)]
            cur_vol = float(np.std(port_ret) * np.sqrt(252) * 100)
            shocked = cur_vol * multiplier
            shocked_std = np.std(port_ret) * multiplier
            new_var = float(abs(np.mean(port_ret) + shocked_std * norm.ppf(0.05)) * 100)
            if np.isnan(new_var):
                new_var = cur_vol * 2
            return {
                "current_volatility": round(cur_vol, 1),
                "shocked_volatility": round(shocked, 1),
                "var_increase": round(new_var, 1),
                "instability_score": min(100, max(0, round(shocked * 1.5))),
            }
        except Exception as e:
            logger.warning(f"volatility_shock failed: {e}")
            return {"current_volatility": 0, "shocked_volatility": 0, "var_increase": 0, "instability_score": 0}

    def _defensive_score(self, metrics: Dict) -> int:
        score = 50
        vol = metrics.get("volatility", 30) * 100 if metrics.get("volatility", 0) < 1 else metrics.get("volatility", 30)
        if vol < 15:
            score += 20
        elif vol < 25:
            score += 10
        else:
            score -= 10
        dd = metrics.get("max_drawdown", 30)
        if dd < 15:
            score += 20
        elif dd < 25:
            score += 10
        else:
            score -= 10
        sharpe = metrics.get("sharpe", 0)
        if sharpe > 1:
            score += 20
        elif sharpe > 0:
            score += 10
        else:
            score -= 10
        beta = metrics.get("beta", 1)
        if beta < 0.8:
            score += 15
        elif beta < 1.2:
            score += 5
        else:
            score -= 10
        hhi = metrics.get("concentration_hhi", 50)
        if hhi < 20:
            score += 15
        elif hhi < 40:
            score += 5
        else:
            score -= 10
        liq = metrics.get("liquidity", 50)
        if liq > 70:
            score += 10
        elif liq > 40:
            score += 5
        else:
            score -= 10
        return max(0, min(100, score))

    def _detect_weaknesses(self, metrics: Dict, sector_exp: Dict, conc: Dict) -> List[Dict]:
        w = []
        vol = metrics.get("volatility", 0)
        if vol > 30:
            w.append({"type": "High Volatility", "severity": "high", "detail": f"Portfolio volatility at {vol}% - above 30% threshold"})
        elif vol > 20:
            w.append({"type": "Elevated Volatility", "severity": "medium", "detail": f"Portfolio volatility at {vol}% - moderate risk"})
        beta = metrics.get("beta", 0)
        if beta > 1.2:
            w.append({"type": "High Beta", "severity": "high", "detail": f"Beta of {beta} - portfolio amplifies market movements"})
        top_h = conc.get("top_holding", 0)
        if top_h > 25:
            w.append({"type": "Concentration Risk", "severity": "high", "detail": f"Top holding is {top_h}% of portfolio - exceeds 25% threshold"})
        elif conc.get("top3", 0) > 50:
            w.append({"type": "Concentration Risk", "severity": "medium", "detail": f"Top 3 holdings represent {conc['top3']}% of portfolio"})
        for sector, pct in sector_exp.items():
            if pct > 40 and sector != "Unknown":
                w.append({"type": "Sector Overexposure", "severity": "high", "detail": f"{sector} sector at {pct}% - exceeds 40% limit"})
            elif pct > 30 and sector != "Unknown":
                w.append({"type": "Sector Exposure", "severity": "medium", "detail": f"{sector} sector exposure at {pct}%"})
        if metrics.get("sharpe", 0) < 0:
            w.append({"type": "Negative Returns", "severity": "high", "detail": "Sharpe ratio is negative - risk not compensated"})
        if metrics.get("liquidity", 0) < 30:
            w.append({"type": "Liquidity Risk", "severity": "high", "detail": "Low portfolio liquidity - exit may be difficult"})
        return w

    def _hedge_recommendations(self, metrics: Dict, sector_exp: Dict, symbols: List[str]) -> List[Dict]:
        recs = []
        if metrics.get("beta", 0) > 1.1:
            recs.append({"strategy": "Reduce Market Beta", "detail": "Add inverse ETFs or put options to hedge beta exposure", "priority": "high"})
        if metrics.get("concentration_hhi", 0) > 30:
            recs.append({"strategy": "Improve Diversification", "detail": "HHI is elevated - distribute across uncorrelated assets", "priority": "high"})
        for sector, pct in sector_exp.items():
            if pct > 35 and sector != "Unknown":
                recs.append({"strategy": f"Reduce {sector} Weight", "detail": f"{sector} at {pct}% exceeds 35% threshold", "priority": "high"})
                break
        if metrics.get("volatility", 0) > 25:
            recs.append({"strategy": "Add Fixed Income", "detail": "Add government bonds to reduce portfolio volatility", "priority": "medium"})
        if metrics.get("sharpe", 0) < 0.5:
            recs.append({"strategy": "Optimize Risk-Return", "detail": "Sharpe ratio is low - consider rebalancing", "priority": "medium"})
        if len(recs) < 2:
            recs.append({"strategy": "Portfolio Stable", "detail": "Current allocation shows adequate diversification", "priority": "low"})
        return recs

    def _market_stress(self, returns: pd.DataFrame) -> Dict:
        try:
            hist = returns.values.flatten()
            hist = hist[~np.isnan(hist)]
            if len(hist) < 20:
                return {"vix_equivalent": 15, "market_breadth": 50, "sector_weakness": 0, "momentum_breakdown": 0, "liquidity_tightening": 0}
            rv = float(np.std(hist[-20:]) * np.sqrt(252) * 100)
            lv = float(np.std(hist) * np.sqrt(252) * 100) if len(hist) >= 252 else rv
            skew = float(pd.Series(hist).skew())
            kurt = float(pd.Series(hist).kurtosis())
            return {
                "vix_equivalent": round(rv, 1),
                "market_breadth": round(max(0, min(100, 50 - skew * 10))),
                "sector_weakness": round(max(0, min(100, kurt * 8))),
                "momentum_breakdown": round(max(0, min(100, abs(kurt) * 5))),
                "liquidity_tightening": round(max(0, min(100, (rv / lv - 1) * 50))) if lv > 0 else 0,
            }
        except Exception as e:
            logger.warning(f"market_stress failed: {e}")
            return {"vix_equivalent": 15, "market_breadth": 50, "sector_weakness": 0, "momentum_breakdown": 0, "liquidity_tightening": 0}

    def _generate_insights(self, vol: float, beta: float, var_data: Dict, dd_data: Dict, sharpe: float, crash: Dict, sector_exp: Dict, conc: Dict, corr_pairs: Dict, defensive: int, scenariolist: List[Dict]) -> List[Dict]:
        insights = []
        vol_pct = vol * 100
        if vol_pct > 25:
            insights.append({"type": "warning", "message": f"Portfolio volatility at {vol_pct:.1f}% - above market average. Consider defensive positioning."})
        elif vol_pct > 18:
            insights.append({"type": "info", "message": f"Portfolio volatility at {vol_pct:.1f}% - within normal range."})
        else:
            insights.append({"type": "success", "message": f"Low portfolio volatility at {vol_pct:.1f}% - strong stability."})

        if beta > 1.1:
            insights.append({"type": "warning", "message": f"Beta of {beta:.2f} - portfolio amplifies market moves by {(beta-1)*100:.0f}%."})
        elif beta < 0.8:
            insights.append({"type": "success", "message": f"Low beta ({beta:.2f}) - portfolio is defensive against market swings."})
        else:
            insights.append({"type": "info", "message": f"Beta of {beta:.2f} - portfolio moves in line with the market."})

        if crash.get("7d", 0) > 30:
            insights.append({"type": "danger", "message": f"Elevated 7d crash probability ({crash['7d']}%) - heightened short-term risk."})

        if defensive < 40:
            insights.append({"type": "danger", "message": f"Defensive score {defensive} - portfolio needs risk reduction measures."})
        elif defensive > 70:
            insights.append({"type": "success", "message": f"Strong defensive score ({defensive}) - portfolio well-protected."})

        top_sector = max(sector_exp.items(), key=lambda x: x[1]) if sector_exp else ("N/A", 0)
        if top_sector[1] > 40:
            insights.append({"type": "warning", "message": f"Portfolio heavily exposed to {top_sector[0]} ({top_sector[1]}%). Consider diversifying."})

        sorted_corr = sorted(corr_pairs.items(), key=lambda x: -abs(x[1])) if corr_pairs else []
        if sorted_corr and abs(sorted_corr[0][1]) > 0.85:
            pair = sorted_corr[0][0].split("|")
            sym_a = pair[0].replace(".NS", "").replace(".BO", "")
            sym_b = pair[1].replace(".NS", "").replace(".BO", "")
            insights.append({"type": "info", "message": f"High correlation ({sorted_corr[0][1]:.2f}) between {sym_a} and {sym_b} - limited diversification benefit."})

        worst_scenario = max(scenariolist, key=lambda x: x.get("expected_loss", 0)) if scenariolist else None
        if worst_scenario and worst_scenario["expected_loss"] > 15:
            insights.append({"type": "warning", "message": f"Worst-case ({worst_scenario['scenario']}) could cause {worst_scenario['expected_loss']}% portfolio loss."})

        var_daily = var_data.get("historical", 0)
        if var_daily > 3:
            insights.append({"type": "info", "message": f"Daily VaR at {var_daily}% - portfolio could lose this in a bad day."})

        vol_rising = crash.get("vol_ratio", 1) > 1.2
        if vol_rising:
            insights.append({"type": "warning", "message": "Volatility rising above 30-day average - increasing market uncertainty."})

        return insights[:10]
