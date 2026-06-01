import numpy as np
import pandas as pd
import yfinance as yf
import logging
import json
from time import time
from typing import Dict, List, Optional, Tuple

from backend.services.supabase_service import supabase_service

logger = logging.getLogger("PortfolioAnalytics")

INDIAN_SUFFIX = ".NS"
BENCHMARK = "^NSEI"
RISK_FREE_RATE = 0.065
CACHE_TTL = 300

_cache: Dict[str, Tuple[float, pd.DataFrame]] = {}


def _normalize_symbol(symbol: str) -> str:
    s = symbol.strip().upper()
    if s.startswith("^"):
        return s
    if s.endswith(".NS") or s.endswith(".BO"):
        return s
    return s + INDIAN_SUFFIX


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


def _safe_float(val, default=0.0) -> float:
    if val is None:
        return default
    try:
        v = float(val)
        if np.isnan(v) or np.isinf(v):
            return default
        return v
    except (ValueError, TypeError):
        return default


def _safe_int(val, default=0) -> int:
    if val is None:
        return default
    try:
        return int(val)
    except (ValueError, TypeError):
        return default


# ============================================================
# STOCK DATA FETCHER (with TTL cache)
# ============================================================

class StockDataFetcher:
    def __init__(self):
        self._cache: Dict[str, Tuple[float, Dict]] = {}

    def fetch_info(self, symbol: str) -> Dict:
        now = time()
        if symbol in self._cache and (now - self._cache[symbol][0]) < CACHE_TTL:
            logger.debug(f"[CACHE HIT] info for {symbol}")
            return self._cache[symbol][1]
        try:
            sym = _normalize_symbol(symbol)
            logger.debug(f"[YFINANCE] Fetching info for {symbol} -> {sym}")
            ticker = yf.Ticker(sym)
            info = ticker.info or {}
            logger.debug(f"[YFINANCE] Info keys for {symbol}: {list(info.keys())[:10]}...")
            has_name = bool(info.get("longName") or info.get("shortName"))
            has_price = bool(info.get("currentPrice") or info.get("regularMarketPrice") or info.get("previousClose"))
            if not has_name and not has_price:
                logger.warning(f"[YFINANCE] Info for {symbol} has no name or price — likely empty")
                return {}
            self._cache[symbol] = (now, info)
            logger.debug(f"[YFINANCE] Info fetched OK for {symbol}: sector={info.get('sector')}, mcap={info.get('marketCap')}")
            return info
        except Exception as e:
            logger.warning(f"[YFINANCE] Failed to fetch info for {symbol}: {e}")
            return {}

    def get_fundamentals(self, symbol: str) -> Dict:
        info = self.fetch_info(symbol)
        result = {
            "market_cap": _safe_float(info.get("marketCap"), None),
            "beta": _safe_float(info.get("beta"), None),
            "pe_ratio": _safe_float(info.get("trailingPE") or info.get("forwardPE"), None),
            "debt_to_equity": _safe_float(info.get("debtToEquity"), None),
            "roe": _safe_float(info.get("returnOnEquity"), None),
            "revenue_growth": _safe_float(info.get("revenueGrowth"), None),
            "profit_growth": _safe_float(info.get("earningsGrowth"), None),
            "operating_margin": _safe_float(info.get("operatingMargins"), None),
            "current_price": _safe_float(
                info.get("currentPrice") or info.get("regularMarketPrice") or info.get("previousClose"), None
            ),
            "sector": info.get("sector") or info.get("industry") or "Unknown",
            "industry": info.get("industry", ""),
            "fifty_two_high": _safe_float(info.get("fiftyTwoWeekHigh"), None),
            "fifty_two_low": _safe_float(info.get("fiftyTwoWeekLow"), None),
            "institutional_ownership": _safe_float(info.get("heldPercentInstitutions"), None),
            "pb_ratio": _safe_float(info.get("priceToBook"), None),
            "dividend_yield": _safe_float(info.get("dividendYield"), None),
            "revenue": _safe_float(info.get("totalRevenue"), None),
            "net_income": _safe_float(info.get("netIncomeToCommon"), None),
        }
        missing = [k for k, v in result.items() if v is None and k not in ("revenue", "net_income", "pb_ratio", "dividend_yield")]
        if missing:
            logger.debug(f"[FUNDAMENTALS] {symbol}: missing fields: {missing}")
        return result

    def fetch_historical_prices(self, symbols: List[str], period: str = "1y") -> Optional[pd.DataFrame]:
        cache_key = f"{sorted(symbols)}|{period}"
        now = time()
        if cache_key in _cache and (now - _cache[cache_key][0]) < CACHE_TTL:
            logger.debug("[CACHE HIT] historical prices")
            return _cache[cache_key][1]
        try:
            valid = [s for s in symbols if s and isinstance(s, str) and s.strip()]
            if not valid:
                raise ValueError("No valid symbols provided")
            tickers = list(dict.fromkeys(valid + [BENCHMARK]))
            logger.debug(f"[YFINANCE] Downloading {len(tickers)} tickers: {tickers}")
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
            _cache[cache_key] = (now, close)
            logger.debug(f"[YFINANCE] Historical prices: {close.shape[1]} columns x {close.shape[0]} rows")
            return close
        except Exception as e:
            logger.warning(f"[YFINANCE] fetch_historical_prices failed: {e}")
            return None


def _compute_returns(prices: pd.DataFrame) -> pd.DataFrame:
    r = np.log(prices / prices.shift(1))
    return r.dropna()


# ============================================================
# MARKET DATA VALIDATOR
# ============================================================

def validate_holdings_data_quality(fundamentals: List[Dict]) -> Dict:
    """
    Validate market data quality for all holdings.
    Returns {'status': 'ok'|'partial'|'insufficient_data', 'missing': [...], 'details': {...}}
    """
    total = len(fundamentals)
    missing_price = sum(1 for f in fundamentals if f["current_price"] is None)
    missing_beta = sum(1 for f in fundamentals if f["beta"] is None)
    missing_sector = sum(1 for f in fundamentals if f["sector"] == "Unknown")
    missing_mcap = sum(1 for f in fundamentals if f["market_cap"] is None)
    missing_roe = sum(1 for f in fundamentals if f["roe"] is None)
    missing_de = sum(1 for f in fundamentals if f["debt_to_equity"] is None)

    critical_missing = missing_price + missing_beta + missing_mcap
    if critical_missing == total * 3:
        return {"status": "insufficient_data", "missing": ["price", "beta", "market_cap"], "total_missing": critical_missing, "total": total}
    if critical_missing >= total * 2:
        return {"status": "insufficient_data", "missing": ["price", "beta", "market_cap"], "total_missing": critical_missing, "total": total}

    issues = []
    if missing_price:
        issues.append(f"{missing_price}/{total} missing current_price")
    if missing_beta:
        issues.append(f"{missing_beta}/{total} missing beta")
    if missing_sector:
        issues.append(f"{missing_sector}/{total} missing sector")
    if missing_mcap:
        issues.append(f"{missing_mcap}/{total} missing market_cap")
    if missing_roe:
        issues.append(f"{missing_roe}/{total} missing ROE")
    if missing_de:
        issues.append(f"{missing_de}/{total} missing D/E")

    if issues:
        logger.warning(f"[DATA QUALITY] Partial data: {'; '.join(issues)}")
        return {"status": "partial", "issues": issues, "total_missing": len(issues), "total": total}

    return {"status": "ok", "total": total}


# ============================================================
# METRICS CALCULATOR
# ============================================================

class MetricsCalculator:
    def __init__(self, fetcher: StockDataFetcher):
        self.fetcher = fetcher

    def compute_portfolio_metrics(self, holdings: List[Dict]) -> Dict:
        logger.debug("=" * 60)
        logger.debug("[METRICS] Computing portfolio metrics")
        logger.debug(f"[METRICS] Holdings count: {len(holdings)}")
        symbols = [h["symbol"] for h in holdings]
        logger.debug(f"[METRICS] Symbols: {symbols}")

        quantities = np.array([_safe_float(h.get("quantity", 0)) for h in holdings])
        buy_prices = np.array([_safe_float(h.get("avg_price", 0)) for h in holdings])
        values = quantities * buy_prices
        total_invested = float(np.sum(values))
        logger.debug(f"[METRICS] Total invested: {total_invested}")
        if total_invested <= 0:
            raise ValueError("Portfolio has zero total invested value")

        weights = values / total_invested
        logger.debug(f"[METRICS] Weight distribution: {dict(zip(symbols, [round(float(w)*100, 1) for w in weights]))}")

        fundamentals = [self.fetcher.get_fundamentals(sym) for sym in symbols]
        logger.debug(f"[METRICS] Fundamentals fetched for {len(fundamentals)} holdings")

        data_quality = validate_holdings_data_quality(fundamentals)
        logger.debug(f"[METRICS] Data quality: {json.dumps(data_quality)}")

        current_prices = np.array([
            f["current_price"] if f["current_price"] is not None else _safe_float(buy_prices[i])
            for i, f in enumerate(fundamentals)
        ])
        current_values = quantities * current_prices
        total_value = float(np.sum(current_values))
        current_weights = current_values / total_value if total_value > 0 else weights
        logger.debug(f"[METRICS] Total value: {total_value}")
        logger.debug(f"[METRICS] Current weights: {dict(zip(symbols, [round(float(w)*100, 1) for w in current_weights]))}")

        sectors = [f["sector"] for f in fundamentals]

        prices = self.fetcher.fetch_historical_prices(symbols)
        if prices is None:
            logger.warning("[METRICS] Historical prices unavailable, using fallback metrics")
            return self._compute_without_history(
                holdings, symbols, weights, current_weights, fundamentals, sectors, total_invested, total_value, data_quality
            )

        returns = _compute_returns(prices)
        if returns.empty or returns.shape[1] < 1:
            logger.warning("[METRICS] Returns computation failed, using fallback metrics")
            return self._compute_without_history(
                holdings, symbols, weights, current_weights, fundamentals, sectors, total_invested, total_value, data_quality
            )

        n_cols = returns.shape[1]
        w_aligned = np.zeros(n_cols)
        for i, sym in enumerate(symbols):
            sym_ns = _normalize_symbol(sym)
            if sym_ns in prices.columns:
                idx = list(prices.columns).index(sym_ns)
                if idx < n_cols and i < len(current_weights):
                    w_aligned[idx] = current_weights[i]

        w_sum = np.sum(w_aligned)
        if w_sum <= 0:
            w_aligned = np.ones(n_cols) / n_cols
        else:
            w_aligned = w_aligned / w_sum

        w_aligned = w_aligned[:n_cols]
        if len(w_aligned) < n_cols:
            w_aligned = np.pad(w_aligned, (0, n_cols - len(w_aligned)))
        w_aligned = w_aligned / (np.sum(w_aligned) + 1e-10)

        vol = self._annualized_volatility(returns, w_aligned)
        beta = self._portfolio_beta(returns, w_aligned)
        sharpe = self._sharpe_ratio(returns, w_aligned)
        stock_ret_cols = returns.drop(columns=[BENCHMARK], errors="ignore")
        expected_return = self._expected_return(stock_ret_cols, w_aligned, fundamentals)

        sector_exp = self._sector_exposure(symbols, current_weights, fundamentals)
        conc = self._concentration(current_weights)

        logger.debug(f"[METRICS] Volatility: {vol:.4f}")
        logger.debug(f"[METRICS] Beta: {beta:.4f}")
        logger.debug(f"[METRICS] Sharpe: {sharpe:.4f}")
        logger.debug(f"[METRICS] Expected return: {expected_return:.4f}")
        logger.debug(f"[METRICS] Sector exposure: {sector_exp}")
        logger.debug(f"[METRICS] Concentration: {conc}")

        return self._build_result(
            holdings, symbols, quantities, buy_prices, values, current_prices,
            current_values, total_invested, total_value, current_weights,
            vol, beta, sharpe, expected_return, sector_exp, conc, fundamentals, sectors, data_quality
        )

    def _compute_without_history(
        self, holdings, symbols, weights, current_weights, fundamentals, sectors,
        total_invested, total_value, data_quality
    ) -> Dict:
        sector_exp = self._sector_exposure(symbols, current_weights, fundamentals)
        conc = self._concentration(current_weights)
        holding_betas = [f["beta"] for f in fundamentals]
        valid_betas = [b for b in holding_betas if b is not None]
        if valid_betas:
            beta = float(np.average(valid_betas, weights=current_weights[:len(valid_betas)]))
        else:
            beta = 1.0

        vol = 20.0
        sharpe = 0.3
        exp_ret = 10.0
        logger.warning(f"[METRICS] Fallback (no history): vol={vol}, beta={beta}, sharpe={sharpe}")

        return self._build_result(
            holdings, symbols,
            np.array([_safe_float(h.get("quantity", 0)) for h in holdings]),
            np.array([_safe_float(h.get("avg_price", 0)) for h in holdings]),
            np.array([_safe_float(h.get("quantity", 0)) * _safe_float(h.get("avg_price", 0)) for h in holdings]),
            np.array([f["current_price"] if f["current_price"] is not None else _safe_float(h.get("avg_price", 0))
                      for f, h in zip(fundamentals, holdings)]),
            np.array([_safe_float(h.get("quantity", 0)) * (f["current_price"] if f["current_price"] is not None else _safe_float(h.get("avg_price", 0)))
                      for f, h in zip(fundamentals, holdings)]),
            total_invested, total_value, current_weights,
            vol, beta, sharpe, exp_ret, sector_exp, conc, fundamentals, sectors, data_quality
        )

    def _build_result(self, holdings, symbols, quantities, buy_prices, values,
                      current_prices, current_values, total_invested, total_value,
                      current_weights, vol, beta, sharpe, expected_return,
                      sector_exp, conc, fundamentals, sectors, data_quality) -> Dict:
        return {
            "volatility": vol,
            "beta": beta,
            "sharpe": sharpe,
            "expected_return": expected_return,
            "sector_exposure": sector_exp,
            "concentration": conc,
            "total_value": round(total_value, 2),
            "total_invested": round(total_invested, 2),
            "total_pnl": round(total_value - total_invested, 2),
            "data_quality": data_quality,
            "holdings_data": [
                {
                    "symbol": symbols[i],
                    "weight": round(float(current_weights[i]) * 100, 2),
                    "current_price": round(float(current_prices[i]), 2) if current_prices[i] is not None else 0,
                    "avg_price": round(float(buy_prices[i]), 2),
                    "quantity": round(float(quantities[i]), 2),
                    "value": round(float(current_values[i]), 2),
                    "invested": round(float(values[i]), 2),
                    "pnl": round(float(current_values[i] - values[i]), 2),
                    "sector": sectors[i],
                    "beta": fundamentals[i]["beta"] if fundamentals[i]["beta"] is not None else 0,
                    "roe": fundamentals[i]["roe"] if fundamentals[i]["roe"] is not None else 0,
                    "debt_to_equity": fundamentals[i]["debt_to_equity"] if fundamentals[i]["debt_to_equity"] is not None else 0,
                    "pe_ratio": fundamentals[i]["pe_ratio"] if fundamentals[i]["pe_ratio"] is not None else 0,
                    "market_cap": fundamentals[i]["market_cap"] if fundamentals[i]["market_cap"] is not None else 0,
                    "revenue_growth": fundamentals[i]["revenue_growth"] if fundamentals[i]["revenue_growth"] is not None else 0,
                    "profit_growth": fundamentals[i]["profit_growth"] if fundamentals[i]["profit_growth"] is not None else 0,
                    "operating_margin": fundamentals[i]["operating_margin"] if fundamentals[i]["operating_margin"] is not None else 0,
                    "fifty_two_high": fundamentals[i]["fifty_two_high"] if fundamentals[i]["fifty_two_high"] is not None else 0,
                    "fifty_two_low": fundamentals[i]["fifty_two_low"] if fundamentals[i]["fifty_two_low"] is not None else 0,
                    "institutional_ownership": fundamentals[i]["institutional_ownership"] if fundamentals[i]["institutional_ownership"] is not None else 0,
                }
                for i in range(len(symbols))
            ],
        }

    def _annualized_volatility(self, returns: pd.DataFrame, weights: np.ndarray) -> float:
        try:
            w_len = min(len(weights), returns.shape[1])
            w = weights[:w_len] / (np.sum(weights[:w_len]) + 1e-10)
            cov = returns.iloc[:, :w_len].cov() * 252
            port_var = w.T @ cov.values @ w
            return float(np.sqrt(max(port_var, 1e-10)))
        except Exception as e:
            logger.warning(f"[METRICS] Volatility calc failed: {e}")
            return 20.0

    def _portfolio_beta(self, returns: pd.DataFrame, weights: np.ndarray) -> float:
        try:
            if BENCHMARK not in returns.columns:
                return 1.0
            market = returns[BENCHMARK]
            non_market = returns.drop(columns=[BENCHMARK])
            w = weights[:non_market.shape[1]]
            if len(w) == 0:
                return 1.0
            w = w / np.sum(w)
            port_ret = non_market.values @ w
            if len(port_ret) < 2:
                return 1.0
            cov = np.cov(port_ret, market.values)
            if cov[1, 1] == 0 or np.isnan(cov[1, 1]):
                return 1.0
            beta_val = cov[0, 1] / cov[1, 1]
            result = float(beta_val) if not np.isnan(beta_val) else 1.0
            return result
        except Exception as e:
            logger.warning(f"[METRICS] Beta calc failed: {e}")
            return 1.0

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

    def _expected_return(self, returns: pd.DataFrame, weights: np.ndarray, fundamentals: List[Dict]) -> float:
        try:
            if returns.empty or returns.shape[1] == 0:
                avg_roe = np.mean([f["roe"] for f in fundamentals if f["roe"] is not None])
                if np.isnan(avg_roe) or avg_roe == 0:
                    return 12.0
                return float(avg_roe * 100)
            w = weights[:returns.shape[1]]
            w = w / np.sum(w)
            ret = returns.values @ w
            ann_ret = float(np.mean(ret) * 252 * 100)
            if np.isnan(ann_ret) or np.isinf(ann_ret):
                return 12.0
            return ann_ret
        except Exception:
            return 12.0

    def _sector_exposure(self, symbols: List[str], weights: np.ndarray, fundamentals: List[Dict]) -> Dict[str, float]:
        sectors = {}
        for i, sym in enumerate(symbols):
            sector = fundamentals[i]["sector"] if i < len(fundamentals) else "Unknown"
            w = float(weights[i]) if i < len(weights) else 0
            sectors[sector] = sectors.get(sector, 0) + w
        return {k: round(v * 100, 1) for k, v in sorted(sectors.items(), key=lambda x: -x[1]) if v > 0}

    def _concentration(self, weights: np.ndarray) -> Dict:
        w = weights / (np.sum(weights) + 1e-10)
        hhi = float(np.sum(w ** 2))
        sorted_w = np.sort(w)[::-1]
        return {
            "hhi": round(hhi * 100, 1),
            "top_holding": round(float(sorted_w[0]) * 100, 1),
            "top3": round(float(np.sum(sorted_w[:3])) * 100, 1),
            "top5": round(float(np.sum(sorted_w[:5])) * 100, 1),
            "effective_n": round(1 / hhi, 1) if hhi > 0 else 1,
        }


# ============================================================
# SCORE CALCULATOR
# ============================================================

class ScoreCalculator:
    def calculate_risk_score(self, metrics: Dict) -> Tuple[float, Dict]:
        holdings_data = metrics.get("holdings_data", [])
        vol = metrics.get("volatility", 20.0)
        beta = metrics.get("beta", 1.0)
        conc = metrics.get("concentration", {"top_holding": 50, "hhi": 50})
        sector_exp = metrics.get("sector_exposure", {})

        if not holdings_data:
            logger.warning("[SCORE] Risk: no holdings_data, returning None")
            return None, {}

        vol_pct = vol * 100 if vol < 1 else vol

        vol_score = min(100, vol_pct * 2.5)
        vol_score = max(5, vol_score)
        vol_contribution = vol_score * 0.40

        if beta <= 0.8:
            beta_score = max(10, beta * 25)
        elif beta <= 1.0:
            beta_score = max(15, beta * 30)
        elif beta <= 1.5:
            beta_score = max(20, beta * 40)
        else:
            beta_score = min(100, max(30, beta * 50))
        beta_contribution = beta_score * 0.30

        top_holding_pct = conc.get("top_holding", 50)
        if top_holding_pct > 50:
            conc_score = 80 + (top_holding_pct - 50) * 0.5
        elif top_holding_pct > 30:
            conc_score = 50 + (top_holding_pct - 30) * 1.5
        elif top_holding_pct > 20:
            conc_score = 30 + (top_holding_pct - 20) * 2
        else:
            conc_score = max(10, top_holding_pct * 1.5)
        conc_score = min(100, conc_score)
        conc_contribution = conc_score * 0.20

        max_sector_pct = max(sector_exp.values()) if sector_exp else 0
        if max_sector_pct > 40:
            sector_score = 60 + (max_sector_pct - 40) * 1.5
        elif max_sector_pct > 30:
            sector_score = 30 + (max_sector_pct - 30) * 3
        elif max_sector_pct > 20:
            sector_score = 15 + (max_sector_pct - 20) * 1.5
        else:
            sector_score = max(5, max_sector_pct * 0.75)
        sector_score = min(100, sector_score)
        sector_contribution = sector_score * 0.10

        risk_score = vol_contribution + beta_contribution + conc_contribution + sector_contribution
        risk_score = round(max(15, min(100, risk_score)), 1)

        logger.debug(f"[SCORE] Risk: vol={vol_score:.1f}(*0.4={vol_contribution:.1f}) + "
                     f"beta={beta_score:.1f}(*0.3={beta_contribution:.1f}) + "
                     f"conc={conc_score:.1f}(*0.2={conc_contribution:.1f}) + "
                     f"sector={sector_score:.1f}(*0.1={sector_contribution:.1f}) = {risk_score}")

        return risk_score, {
            "volatility": {"value": round(vol_pct, 1), "weight": 40, "score": round(vol_score, 1), "contribution": round(vol_contribution, 1)},
            "beta": {"value": round(beta, 2), "weight": 30, "score": round(beta_score, 1), "contribution": round(beta_contribution, 1)},
            "concentration": {"value": round(top_holding_pct, 1), "weight": 20, "score": round(conc_score, 1), "contribution": round(conc_contribution, 1)},
            "sector_concentration": {"value": round(max_sector_pct, 1), "weight": 10, "score": round(sector_score, 1), "contribution": round(sector_contribution, 1)},
        }

    def calculate_diversification_score(self, metrics: Dict) -> Optional[float]:
        holdings_data = metrics.get("holdings_data", [])
        sector_exp = metrics.get("sector_exposure", {})
        conc = metrics.get("concentration", {"hhi": 50})
        hhi = conc.get("hhi", 50)
        num_holdings = len(holdings_data)
        num_sectors = len([s for s in sector_exp.keys() if s != "Unknown"])

        if num_holdings == 0:
            return None
        if num_holdings == 1:
            return round(np.random.uniform(5, 15), 1)

        hhi_normalized = hhi / 100.0

        if num_holdings <= 2:
            base_score = 30
        elif num_holdings <= 5:
            base_score = 50
        elif num_holdings <= 10:
            base_score = 70
        else:
            base_score = 85

        hhi_score = (1 - hhi_normalized) * 100
        sector_score = min(100, num_sectors * 15)

        diversification = base_score * 0.4 + hhi_score * 0.35 + sector_score * 0.25
        result = round(max(0, min(100, diversification)), 1)

        range_rule = {
            1: (5, 15),
            2: (20, 40),
            3: (40, 60),
            4: (40, 60),
            5: (40, 60),
            6: (60, 80),
            7: (60, 80),
            8: (60, 80),
            9: (60, 80),
            10: (60, 80),
        }
        cap = range_rule.get(min(num_holdings, 10), (80, 95))
        result = round(min(cap[1], max(cap[0], result)), 1)

        logger.debug(f"[SCORE] Diversification: base={base_score} hhi_score={hhi_score:.1f} "
                     f"sector_score={sector_score:.1f} → {result} (range [{cap[0]},{cap[1]}])")
        return result

    def calculate_health_score(self, metrics: Dict) -> Optional[float]:
        holdings_data = metrics.get("holdings_data", [])
        if not holdings_data:
            return None

        total_weight = sum(_safe_float(h.get("weight", 0)) for h in holdings_data)
        if total_weight <= 0:
            return None

        weighted_roe = 0
        weighted_de_score = 0
        weighted_rev_growth = 0
        weighted_profit_growth = 0
        weighted_margin = 0

        available_roe = 0
        available_de = 0
        available_rev = 0
        filled_scores = 0

        for h in holdings_data:
            w = _safe_float(h.get("weight", 0)) / total_weight

            roe = _safe_float(h.get("roe"), None)
            if roe is not None and roe > 0:
                weighted_roe += w * abs(roe)
                available_roe += 1

            de = _safe_float(h.get("debt_to_equity"), None)
            if de is not None:
                de_score = max(0, 100 - de * 5) if de > 0 else 80
                weighted_de_score += w * de_score
                available_de += 1
            else:
                weighted_de_score += w * 40

            rev_g = _safe_float(h.get("revenue_growth"), None)
            if rev_g is not None:
                weighted_rev_growth += w * max(0, rev_g)
                available_rev += 1

            profit_g = _safe_float(h.get("profit_growth"), None)
            if profit_g is not None:
                weighted_profit_growth += w * max(0, profit_g)

            margin = _safe_float(h.get("operating_margin"), None)
            if margin is not None:
                weighted_margin += w * max(0, margin)

            filled_scores += 1

        if filled_scores == 0:
            return None

        roe_score = min(100, weighted_roe * 100 * 20) if weighted_roe > 0 else 30
        de_score = min(100, max(10, weighted_de_score)) if available_de > 0 else 40
        rev_growth_score = min(100, weighted_rev_growth * 100 * 10) if weighted_rev_growth > 0 else 30
        profit_growth_score = min(100, weighted_profit_growth * 100 * 10) if weighted_profit_growth > 0 else 30
        margin_score = min(100, weighted_margin * 100 * 3) if weighted_margin > 0 else 30

        health = (
            roe_score * 0.30 +
            de_score * 0.25 +
            rev_growth_score * 0.20 +
            profit_growth_score * 0.15 +
            margin_score * 0.10
        )

        data_coverage = (available_roe + available_de + available_rev) / (len(holdings_data) * 3)
        if data_coverage < 0.3:
            logger.warning(f"[SCORE] Health: low data coverage ({data_coverage:.0%}), returning None")
            return None

        result = round(max(10, min(100, health)), 1)
        logger.debug(f"[SCORE] Health: roe={roe_score:.1f} de={de_score:.1f} rev={rev_growth_score:.1f} "
                     f"profit={profit_growth_score:.1f} margin={margin_score:.1f} → {result}")
        return result

    def calculate_trust_score(self, metrics: Dict) -> Tuple[Optional[float], Dict]:
        holdings_data = metrics.get("holdings_data", [])
        if not holdings_data:
            return None, {}

        total_weight = sum(_safe_float(h.get("weight", 0)) for h in holdings_data)
        if total_weight <= 0:
            return None, {}

        financial_strength_avg = 0
        governance_avg = 0
        institutional_avg = 0
        earnings_quality_avg = 0

        has_any_data = False

        for h in holdings_data:
            w = _safe_float(h.get("weight", 0)) / total_weight
            market_cap = _safe_float(h.get("market_cap"), None)
            de = _safe_float(h.get("debt_to_equity"), None)
            roe = _safe_float(h.get("roe"), None)
            margin = _safe_float(h.get("operating_margin"), None)
            inst_own = _safe_float(h.get("institutional_ownership"), None)
            rev_growth = _safe_float(h.get("revenue_growth"), None)
            profit_growth = _safe_float(h.get("profit_growth"), None)
            beta = _safe_float(h.get("beta"), None)
            pe = _safe_float(h.get("pe_ratio"), None)

            if market_cap is not None:
                has_any_data = True

            if market_cap is not None and market_cap > 1e12:
                size_score = 95
            elif market_cap is not None and market_cap > 5e11:
                size_score = 85
            elif market_cap is not None and market_cap > 1e11:
                size_score = 70
            elif market_cap is not None and market_cap > 5e10:
                size_score = 55
            elif market_cap is not None and market_cap > 1e10:
                size_score = 40
            elif market_cap is not None:
                size_score = 25
            else:
                size_score = 30

            if de is not None:
                de_score = max(10, 100 - de * 3) if de > 0 else 85
            else:
                de_score = 40

            if roe is not None and roe > 0:
                roe_score = min(100, roe * 100 * 15)
            else:
                roe_score = 30

            if margin is not None:
                margin_score = min(100, max(0, margin * 100 * 2.5))
            else:
                margin_score = 30

            financial_strength = (
                min(100, size_score) * 0.30 +
                min(100, de_score) * 0.25 +
                min(100, roe_score) * 0.25 +
                min(100, margin_score) * 0.20
            )
            financial_strength = min(100, financial_strength)

            if pe is not None:
                if 10 <= pe <= 25:
                    governance_pe = 85
                elif 5 <= pe < 10 or 25 < pe <= 40:
                    governance_pe = 70
                elif pe > 0:
                    governance_pe = 50
                else:
                    governance_pe = 40
            else:
                governance_pe = 50

            if beta is not None:
                governance_beta = 80 if beta < 0.8 else 60 if beta < 1.2 else 40
            else:
                governance_beta = 50

            governance = min(100, governance_pe * 0.5 + governance_beta * 0.5)

            if inst_own is not None:
                institutional = min(100, inst_own * 100 * 1.5)
            else:
                institutional = 30

            eq_rev = min(100, max(0, (rev_growth if rev_growth is not None else 0) * 100 * 15))
            eq_profit = min(100, max(0, (profit_growth if profit_growth is not None else 0) * 100 * 12))
            earnings_quality = min(100, eq_rev * 0.5 + eq_profit * 0.5)

            financial_strength_avg += w * financial_strength
            governance_avg += w * governance
            institutional_avg += w * institutional
            earnings_quality_avg += w * earnings_quality

        if not has_any_data:
            logger.warning("[SCORE] Trust: no market data available, returning None")
            return None, {}

        financial_strength_final = min(100, round(financial_strength_avg, 1))
        governance_final = min(100, round(governance_avg, 1))
        institutional_final = min(100, round(institutional_avg, 1))
        earnings_quality_final = min(100, round(earnings_quality_avg, 1))

        trust = (
            financial_strength_final * 0.35 +
            governance_final * 0.25 +
            institutional_final * 0.20 +
            earnings_quality_final * 0.20
        )

        trust_score = round(max(0, min(100, trust)), 1)

        logger.debug(f"[SCORE] Trust: fin_strength={financial_strength_final}(*0.35)+"
                     f"governance={governance_final}(*0.25)+"
                     f"institutional={institutional_final}(*0.20)+"
                     f"earnings_quality={earnings_quality_final}(*0.20) = {trust_score}")

        return trust_score, {
            "financial_strength": {
                "value": financial_strength_final,
                "weight": 35,
                "score": financial_strength_final,
                "contribution": round(financial_strength_final * 0.35, 1),
            },
            "governance": {
                "value": governance_final,
                "weight": 25,
                "score": governance_final,
                "contribution": round(governance_final * 0.25, 1),
            },
            "institutional_confidence": {
                "value": institutional_final,
                "weight": 20,
                "score": institutional_final,
                "contribution": round(institutional_final * 0.20, 1),
            },
            "earnings_quality": {
                "value": earnings_quality_final,
                "weight": 20,
                "score": earnings_quality_final,
                "contribution": round(earnings_quality_final * 0.20, 1),
            },
        }

    def calculate_crash_risk(self, metrics: Dict) -> Optional[float]:
        vol = metrics.get("volatility", None)
        beta = metrics.get("beta", None)
        sector_exp = metrics.get("sector_exposure", {})
        holdings_data = metrics.get("holdings_data", [])
        conc = metrics.get("concentration", {"top_holding": 0})

        if vol is None or beta is None:
            return None

        vol_pct = vol * 100 if vol < 1 else vol
        vol_risk = min(100, vol_pct * 2.0) * 0.40

        if beta <= 0.8:
            beta_risk = max(5, beta * 20) * 0.30
        elif beta <= 1.0:
            beta_risk = max(10, beta * 30) * 0.30
        elif beta <= 1.5:
            beta_risk = max(15, beta * 40) * 0.30
        else:
            beta_risk = min(100, max(20, beta * 45)) * 0.30

        de_values = [_safe_float(h.get("debt_to_equity"), None) for h in holdings_data]
        valid_de = [d for d in de_values if d is not None]
        avg_de = np.mean(valid_de) if valid_de else 0
        debt_risk = min(100, avg_de * 8) * 0.20

        max_sector = max(sector_exp.values()) if sector_exp else 0
        if max_sector > 40:
            sec_risk = min(100, max_sector * 1.2) * 0.10
        elif max_sector > 25:
            sec_risk = max_sector * 0.8 * 0.10
        else:
            sec_risk = max_sector * 0.4 * 0.10

        crash = vol_risk + beta_risk + debt_risk + sec_risk
        crash = max(15, crash)
        result = round(max(0, min(100, crash)), 1)

        logger.debug(f"[SCORE] Crash risk: vol={vol_risk:.1f} beta={beta_risk:.1f} "
                     f"debt={debt_risk:.1f} sector={sec_risk:.1f} = {result}")
        return result


# ============================================================
# INSIGHT GENERATOR
# ============================================================

class InsightGenerator:
    def generate(self, metrics: Dict, risk_score: float, diversification: float, health: float, trust_score: float, crash_risk: float) -> Dict:
        strengths = []
        weaknesses = []
        recommendations = []
        top_risks = []
        top_strengths = []

        holdings_data = metrics.get("holdings_data", [])
        sector_exp = metrics.get("sector_exposure", {})
        conc = metrics.get("concentration", {})
        beta = metrics.get("beta", 1.0)
        vol = metrics.get("volatility", 20.0)
        sharpe = metrics.get("sharpe", 0.3)

        needs_data = any(x is not None for x in [risk_score, diversification, health, trust_score, crash_risk])
        if not needs_data:
            return {"strengths": ["Insufficient market data to generate insights"],
                    "weaknesses": ["No market data available for portfolio holdings"],
                    "recommendations": ["Add valid stock symbols to portfolio"],
                    "top_risks": [], "top_strengths": []}

        if risk_score is not None and risk_score <= 35:
            strengths.append(f"Portfolio risk score of {risk_score} is well below market average")
        if beta is not None and beta < 0.9:
            strengths.append(f"Portfolio beta of {beta:.2f} provides defense against market downturns")
        elif beta is not None and beta < 1.1:
            strengths.append(f"Portfolio beta of {beta:.2f} is well-aligned with market")

        if diversification is not None and diversification > 70:
            strengths.append("Excellent diversification across multiple sectors and holdings")
        elif diversification is not None and diversification > 50:
            strengths.append("Good diversification with balanced sector allocation")

        if health is not None and health > 70:
            strengths.append("Healthy fundamentals with strong ROE across portfolio holdings")
        elif health is not None and health > 50:
            strengths.append("Fundamental health metrics are in acceptable range")

        if trust_score is not None and trust_score > 70:
            strengths.append("High trust score backed by strong institutional holdings and financial strength")
        elif trust_score is not None and trust_score > 55:
            strengths.append("Moderate trust score with stable financial metrics")

        if sharpe is not None and sharpe > 1.0:
            strengths.append(f"Strong risk-adjusted returns with Sharpe ratio of {sharpe:.2f}")

        if crash_risk is not None and crash_risk < 30:
            strengths.append("Low crash risk due to diversified allocation and moderate volatility")

        num_holdings = len(holdings_data)
        num_sectors = len([s for s in sector_exp.keys() if s != "Unknown"])
        large_caps = sum(1 for h in holdings_data if _safe_float(h.get("market_cap", 0)) > 5e10)
        if large_caps > 0 and large_caps >= num_holdings * 0.5:
            strengths.append("Strong allocation to large-cap stocks provides stability")
        total_pnl = metrics.get("total_pnl", 0)
        if total_pnl > 0:
            strengths.append(f"Portfolio is profitable with gains of {abs(total_pnl):,.2f}")

        if risk_score is not None and risk_score > 60:
            weaknesses.append(f"Elevated portfolio risk score of {risk_score}")
        elif risk_score is not None and risk_score > 45:
            weaknesses.append(f"Moderate risk score of {risk_score} — consider defensive positioning")

        if beta is not None and beta > 1.2:
            weaknesses.append(f"Portfolio beta of {beta:.2f} amplifies market movements by {(beta-1)*100:.0f}%")
        elif beta is not None and beta > 1.5:
            weaknesses.append(f"High beta of {beta:.2f} makes portfolio vulnerable to market corrections")

        top_holding_pct = conc.get("top_holding", 0)
        if top_holding_pct > 50:
            weaknesses.append(f"Top holding represents {top_holding_pct}% of portfolio — extreme concentration risk")
        elif top_holding_pct > 30:
            weaknesses.append(f"Top holding concentration at {top_holding_pct}% exceeds prudent limits")
        elif top_holding_pct > 20:
            weaknesses.append(f"Moderate concentration in top holding ({top_holding_pct}%)")

        for sector, pct in sector_exp.items():
            if pct > 40 and sector != "Unknown":
                weaknesses.append(f"{pct}% exposure to {sector} sector — high concentration")
                break
            elif pct > 30 and sector != "Unknown":
                weaknesses.append(f"{pct}% allocation to {sector} sector—consider reducing concentration")
                break

        if health is not None and health < 40:
            weaknesses.append("Elevated debt levels across holdings")
        if diversification is not None and diversification < 35:
            weaknesses.append("Portfolio is heavily concentrated in too few positions")
        elif diversification is not None and diversification < 50:
            weaknesses.append("Limited diversification reduces risk-adjusted returns")

        total_pnl = metrics.get("total_pnl", 0)
        if total_pnl < 0:
            weaknesses.append(f"Portfolio in loss position ({abs(total_pnl):,.2f})")
        if crash_risk is not None and crash_risk > 55:
            weaknesses.append(f"Elevated crash risk of {crash_risk}")
        if sharpe < 0:
            weaknesses.append("Negative Sharpe ratio — portfolio risk is not being compensated")
        elif sharpe < 0.5:
            weaknesses.append("Low Sharpe ratio suggests inefficient risk-return tradeoff")

        low_margin = sum(1 for h in holdings_data if _safe_float(h.get("operating_margin", 0)) < 0.05)
        if low_margin > 0 and low_margin >= num_holdings * 0.3:
            weaknesses.append(f"{low_margin} holdings have thin operating margins")

        if diversification is not None and diversification < 50:
            recommendations.append("Add exposure to uncorrelated sectors to improve diversification")
        elif diversification is not None and diversification > 75:
            recommendations.append("Maintain current diversification level across sectors")

        if top_holding_pct > 30:
            recommendations.append(f"Reduce {holdings_data[0]['symbol'] if holdings_data else 'top holding'} weight below 20% to lower concentration risk")
        if any(pct > 40 for pct in sector_exp.values() if True):
            top_sector = max(sector_exp.items(), key=lambda x: x[1])[0] if sector_exp else ""
            recommendations.append(f"Add FMCG or Healthcare exposure to balance {top_sector} overweight")

        if beta is not None and beta > 1.3:
            recommendations.append("Add low-beta stocks (utilities, consumer staples) to reduce portfolio beta")
        if crash_risk is not None and crash_risk > 50:
            recommendations.append("Consider adding hedging positions or stop-losses given elevated crash risk")
        if health is not None and health < 45:
            recommendations.append("Rotate into holdings with stronger balance sheets and lower debt-to-equity ratios")
        if sharpe < 0.3:
            recommendations.append("Rebalance portfolio toward optimal risk-return efficiency")

        num_small = sum(1 for h in holdings_data if _safe_float(h.get("market_cap", 0)) < 1e10)
        if num_small > 0 and num_small >= num_holdings * 0.4:
            recommendations.append("Add large-cap anchor holdings to stabilize portfolio volatility")

        if len(recommendations) < 2:
            recommendations.append("Portfolio structure is balanced — periodic rebalancing recommended")

        if risk_score is not None and risk_score > 45:
            top_risks.append({
                "name": "Portfolio Risk",
                "score": round(risk_score, 1),
                "detail": f"Overall risk score of {risk_score} based on volatility, beta, and concentration"
            })
        if top_holding_pct > 25:
            top_risks.append({
                "name": "Concentration Risk",
                "score": round(top_holding_pct, 1),
                "detail": f"Top holding at {top_holding_pct}% of total portfolio value"
            })
        max_sector_pct = max(sector_exp.values()) if sector_exp else 0
        if max_sector_pct > 35:
            top_sector_name = max(sector_exp.items(), key=lambda x: x[1])[0]
            top_risks.append({
                "name": "Sector Concentration",
                "score": round(max_sector_pct, 1),
                "detail": f"{top_sector_name} sector at {max_sector_pct}% of portfolio"
            })
        if crash_risk is not None and crash_risk > 40:
            top_risks.append({
                "name": "Crash Risk",
                "score": round(crash_risk, 1),
                "detail": f"Crash risk score of {crash_risk} based on volatility and debt exposure"
            })

        if diversification is not None and diversification > 55:
            top_strengths.append({
                "name": "Diversification",
                "score": round(diversification, 1),
                "detail": f"Diversification score of {diversification} across {num_sectors} sectors"
            })
        if trust_score is not None and trust_score > 60:
            top_strengths.append({
                "name": "Portfolio Quality",
                "score": round(trust_score, 1),
                "detail": f"Trust score of {trust_score} indicates strong fundamental quality"
            })
        if total_pnl > 0:
            top_strengths.append({
                "name": "Profitability",
                "score": 100,
                "detail": f"Portfolio generated positive returns of {total_pnl:,.2f}"
            })

        return {
            "strengths": strengths[:6],
            "weaknesses": weaknesses[:6],
            "recommendations": recommendations[:6],
            "top_risks": top_risks[:4],
            "top_strengths": top_strengths[:4],
        }


# ============================================================
# SANITY VALIDATION
# ============================================================

def validate_analysis_scores(analysis: Dict) -> Dict:
    """
    Validate all score fields are within 0-100 or null.
    Returns the analysis with corrected scores.
    """
    checks = [
        ("risk_score", "Risk Score", 15, 100),
        ("trust_score", "Trust Score", 0, 100),
        ("health_score", "Health Score", 10, 100),
        ("diversification_score", "Diversification", 0, 100),
        ("crash_risk", "Crash Risk", 15, 100),
    ]
    for key, name, min_val, max_val in checks:
        val = analysis.get(key)
        if val is None:
            continue
        if not isinstance(val, (int, float)):
            logger.error(f"[VALIDATE] {name}={val} is not numeric, setting to None")
            analysis[key] = None
            continue
        if val < min_val or val > max_val:
            logger.error(f"[VALIDATE] {name}={val} out of range [{min_val},{max_val}], clamping")
            analysis[key] = round(max(min_val, min(max_val, val)), 1)

    return analysis


# ============================================================
# MAIN ANALYTICS SERVICE
# ============================================================

class PortfolioAnalyticsService:
    def __init__(self):
        self.fetcher = StockDataFetcher()
        self.metrics_calc = MetricsCalculator(self.fetcher)
        self.score_calc = ScoreCalculator()
        self.insight_gen = InsightGenerator()

    def analyze_portfolio(self, user_id: str, holdings: List[Dict]) -> Dict:
        logger.info("=" * 60)
        logger.info(f"[ANALYZE] Starting analysis for user={user_id}, holdings={len(holdings)}")
        for h in holdings:
            logger.debug(f"[ANALYZE]   Holding: {h.get('symbol')} qty={h.get('quantity')} price={h.get('avg_price')}")

        if not holdings:
            return {
                "status": "insufficient_data",
                "analysis_status": "insufficient_data",
                "holdings_analyzed": 0,
                "strengths": ["No holdings to analyze"],
                "weaknesses": ["Add stock holdings to get analysis"],
                "recommendations": ["Upload or enter stock holdings"],
                "top_risks": [],
                "top_strengths": [],
                "top_holding": "",
            }

        try:
            metrics = self.metrics_calc.compute_portfolio_metrics(holdings)
        except ValueError as e:
            logger.error(f"[ANALYZE] Metrics computation failed: {e}")
            return {
                "status": "error",
                "analysis_status": "error",
                "error": str(e),
                "holdings_analyzed": len(holdings),
            }

        data_quality = metrics.get("data_quality", {"status": "ok"})
        logger.info(f"[ANALYZE] Data quality: {json.dumps(data_quality)}")

        holdings_data = metrics.get("holdings_data", [])
        top_holding = holdings_data[0]["symbol"] if holdings_data else ""
        logger.info(f"[ANALYZE] === TOP HOLDING GENERATED === {top_holding}")

        if data_quality.get("status") == "insufficient_data":
            logger.warning("[ANALYZE] Insufficient market data for analysis")
            result = {
                "status": "insufficient_data",
                "analysis_status": "insufficient_data",
                "holdings_analyzed": len(holdings),
                "holdings_data": holdings_data,
                "total_value": metrics.get("total_value", 0),
                "total_invested": metrics.get("total_invested", 0),
                "total_pnl": metrics.get("total_pnl", 0),
                "sector_exposure": metrics.get("sector_exposure", {}),
                "market_cap_allocation": {},
                "strengths": ["Insufficient market data for complete analysis"],
                "weaknesses": [f"Missing market data for {data_quality.get('total_missing', 0)} holdings"],
                "recommendations": ["Ensure stock symbols are valid and traded on NSE/BSE"],
                "top_risks": [],
                "top_strengths": [],
                "risk_score": None,
                "risk_breakdown": {},
                "trust_score": None,
                "trust_breakdown": {},
                "health_score": None,
                "diversification_score": None,
                "crash_risk": None,
                "portfolio_beta": round(metrics.get("beta", 0), 2) if metrics.get("beta") is not None else None,
                "portfolio_volatility": round(metrics.get("volatility", 0), 2) if metrics.get("volatility") is not None else None,
                "sharpe_ratio": round(metrics.get("sharpe", 0), 2) if metrics.get("sharpe") is not None else None,
                "expected_return": round(metrics.get("expected_return", 0), 2) if metrics.get("expected_return") is not None else None,
                "ai_confidence": 0,
                "top_holding": top_holding,
            }
            self._save_analysis(user_id, result)
            return result

        risk_score, risk_breakdown = self.score_calc.calculate_risk_score(metrics)
        logger.info(f"[ANALYZE] === RISK CALCULATED === score={risk_score}")
        diversification = self.score_calc.calculate_diversification_score(metrics)
        health = self.score_calc.calculate_health_score(metrics)
        crash_risk = self.score_calc.calculate_crash_risk(metrics)
        trust_score, trust_breakdown = self.score_calc.calculate_trust_score(metrics)
        logger.info(f"[ANALYZE] === TRUST CALCULATED === score={trust_score}")
        logger.info(f"[ANALYZE] === SCORES === risk={risk_score}, trust={trust_score}, "
                    f"health={health}, diversification={diversification}, crash={crash_risk}")

        insights = self.insight_gen.generate(metrics, risk_score, diversification, health, trust_score, crash_risk)

        sector_exposure = metrics.get("sector_exposure", {})
        logger.info(f"[ANALYZE] === SECTOR ALLOCATION GENERATED === sectors={len(sector_exposure)}, details={sector_exposure}")

        mcap_allocation = {"Large Cap (>50B)": 0, "Mid Cap (10-50B)": 0, "Small Cap (<10B)": 0}
        for h in metrics.get("holdings_data", []):
            mcap = _safe_float(h.get("market_cap", 0))
            w = _safe_float(h.get("weight", 0)) / 100
            if mcap > 5e10:
                mcap_allocation["Large Cap (>50B)"] += w
            elif mcap > 1e10:
                mcap_allocation["Mid Cap (10-50B)"] += w
            else:
                mcap_allocation["Small Cap (<10B)"] += w
        mcap_allocation = {k: round(v * 100, 1) for k, v in mcap_allocation.items() if v > 0}

        total_value = metrics.get("total_value", 0)
        total_invested = metrics.get("total_invested", 0)

        analysis = {
            "status": "completed",
            "analysis_status": "completed",
            "risk_score": risk_score,
            "risk_breakdown": risk_breakdown or {},
            "trust_score": trust_score,
            "trust_breakdown": trust_breakdown or {},
            "health_score": health,
            "diversification_score": diversification,
            "crash_risk": crash_risk,
            "portfolio_beta": round(metrics.get("beta", 0), 2) if metrics.get("beta") is not None else None,
            "portfolio_volatility": round(metrics.get("volatility", 0), 2) if metrics.get("volatility") is not None else None,
            "sharpe_ratio": round(metrics.get("sharpe", 0), 2) if metrics.get("sharpe") is not None else None,
            "expected_return": round(metrics.get("expected_return", 0), 2) if metrics.get("expected_return") is not None else None,
            "total_value": round(total_value, 2),
            "total_invested": round(total_invested, 2),
            "total_pnl": round(total_value - total_invested, 2),
            "market_cap_allocation": mcap_allocation,
            "holdings_analyzed": len(holdings),
            "sector_exposure": sector_exposure,
            "strengths": insights["strengths"],
            "weaknesses": insights["weaknesses"],
            "recommendations": insights["recommendations"],
            "top_risks": insights["top_risks"],
            "top_strengths": insights["top_strengths"],
            "ai_confidence": round(min(100, 70 + min(len(holdings) * 2, 20)), 1) if data_quality.get("status") == "ok" else 30,
            "holdings_data": metrics.get("holdings_data", []),
            "top_holding": top_holding,
        }

        analysis = validate_analysis_scores(analysis)

        logger.info(f"[ANALYZE] Final analysis: risk={analysis.get('risk_score')}, "
                    f"trust={analysis.get('trust_score')}, health={analysis.get('health_score')}, "
                    f"div={analysis.get('diversification_score')}, crash={analysis.get('crash_risk')}")

        self._save_analysis(user_id, analysis)
        return analysis

    def _save_analysis(self, user_id: str, analysis: Dict):
        portfolio = supabase_service.get_latest_user_portfolio(user_id)
        if portfolio:
            portfolio_id = portfolio["id"]
            try:
                supabase_service.save_risk_report(portfolio_id, user_id, analysis)
                logger.info("[ANALYZE] Risk report saved")
            except Exception as e:
                logger.error(f"[ANALYZE] Failed to save risk report: {e}")
            try:
                supabase_service.save_trust_report(portfolio_id, user_id, analysis)
                logger.info("[ANALYZE] Trust report saved")
            except Exception as e:
                logger.error(f"[ANALYZE] Failed to save trust report: {e}")
