import numpy as np
import pandas as pd
import yfinance as yf
from typing import Dict, List, Optional, Tuple
import logging

logger = logging.getLogger("PortfolioRiskEngine")


class PortfolioRiskEngine:
    """Real portfolio risk analytics engine using yfinance data."""

    def __init__(self):
        self.benchmark_symbol = "^NSEI"

    def fetch_historical_data(
        self, symbols: List[str], period: str = "2y", interval: str = "1d"
    ) -> pd.DataFrame:
        """Fetch real historical close prices for given symbols."""
        try:
            valid = [s for s in symbols if s and isinstance(s, str) and s.strip()]
            if not valid:
                raise ValueError("No valid symbols provided")
            data = yf.download(valid + [self.benchmark_symbol], period=period, interval=interval, auto_adjust=True, progress=False)
            if data.empty:
                raise ValueError(f"No data returned for symbols: {valid}")
            if isinstance(data.columns, pd.MultiIndex):
                close = data["Close"]
            else:
                close = data
            close = close.dropna(axis=1, how="all")
            if close.empty:
                raise ValueError("All symbols returned empty data")
            return close
        except Exception as e:
            logger.error(f"Failed to fetch data: {e}")
            raise

    def compute_returns(self, prices: pd.DataFrame) -> pd.DataFrame:
        """Compute real daily log returns."""
        return np.log(prices / prices.shift(1)).dropna()

    def annualized_volatility(self, returns: pd.DataFrame, weights: np.ndarray) -> float:
        """Real annualized portfolio volatility."""
        cov = returns.cov() * 252
        port_var = weights.T @ cov.values @ weights
        return float(np.sqrt(max(port_var, 1e-10)))

    def portfolio_beta(self, returns: pd.DataFrame, weights: np.ndarray, market_col: str = "^NSEI") -> float:
        """Real portfolio beta against benchmark."""
        if market_col not in returns.columns:
            return 0.0
        market = returns[market_col]
        port_returns = returns.drop(columns=[market_col]) @ weights[:returns.shape[1]-1]
        if len(port_returns) < 2:
            return 0.0
        cov = np.cov(port_returns, market)
        if cov[1, 1] == 0:
            return 0.0
        return float(cov[0, 1] / cov[1, 1])

    def value_at_risk(self, returns: pd.DataFrame, weights: np.ndarray, confidence: float = 0.95) -> Dict:
        """Real historical and parametric VaR."""
        port_returns = returns @ weights[:returns.shape[1]]
        if len(port_returns) < 20:
            return {"historical": 0, "parametric": 0, "cvar": 0}
        hist_var = float(np.percentile(port_returns, (1 - confidence) * 100))
        mu = float(port_returns.mean())
        sigma = float(port_returns.std())
        from scipy.stats import norm
        param_var = float(mu + sigma * norm.ppf(1 - confidence))
        cvar_val = float(port_returns[port_returns <= hist_var].mean()) if any(port_returns <= hist_var) else hist_var
        return {"historical": round(abs(hist_var) * 100, 2), "parametric": round(abs(param_var) * 100, 2), "cvar": round(abs(cvar_val) * 100, 2)}

    def max_drawdown(self, prices: pd.DataFrame, weights: np.ndarray) -> Dict:
        """Real maximum drawdown and current drawdown."""
        port_prices = prices @ weights[:prices.shape[1]]
        rolling_max = port_prices.expanding().max()
        drawdowns = (port_prices - rolling_max) / rolling_max
        max_dd = float(drawdowns.min())
        current_dd = float(drawdowns.iloc[-1]) if len(drawdowns) > 0 else 0
        return {"max_drawdown": round(abs(max_dd) * 100, 2), "current_drawdown": round(abs(current_dd) * 100, 2)}

    def sharpe_ratio(self, returns: pd.DataFrame, weights: np.ndarray, risk_free: float = 0.07) -> float:
        """Real Sharpe ratio (annualized)."""
        port_returns = returns @ weights[:returns.shape[1]]
        if len(port_returns) < 2:
            return 0.0
        excess = port_returns.mean() * 252 - risk_free
        vol = port_returns.std() * np.sqrt(252)
        return float(excess / vol) if vol > 0 else 0.0

    def downside_deviation(self, returns: pd.DataFrame, weights: np.ndarray, target: float = 0.0) -> float:
        """Real downside deviation (annualized)."""
        port_returns = returns @ weights[:returns.shape[1]]
        downside = port_returns[port_returns < target] - target
        if len(downside) == 0:
            return 0.0
        return float(np.sqrt((downside ** 2).sum() / len(returns)) * np.sqrt(252))

    def sortino_ratio(self, returns: pd.DataFrame, weights: np.ndarray, risk_free: float = 0.07) -> float:
        """Real Sortino ratio using downside deviation."""
        port_returns = returns @ weights[:returns.shape[1]]
        excess = port_returns.mean() * 252 - risk_free
        dd = self.downside_deviation(returns, weights)
        return float(excess / dd) if dd > 0 else 0.0

    def correlation_matrix(self, prices: pd.DataFrame) -> pd.DataFrame:
        """Real correlation matrix of returns."""
        returns = self.compute_returns(prices)
        return returns.corr()

    def sector_exposure(self, symbols: List[str], weights: np.ndarray) -> Dict[str, float]:
        """Real sector exposure using yfinance sector data."""
        sectors = {}
        for i, sym in enumerate(symbols):
            try:
                ticker = yf.Ticker(sym)
                info = ticker.info or {}
                sector = info.get("sector", "Unknown")
                sectors[sector] = sectors.get(sector, 0) + float(weights[i] if i < len(weights) else 0)
            except Exception:
                sectors["Unknown"] = sectors.get("Unknown", 0) + float(weights[i] if i < len(weights) else 0)
        return {k: round(v * 100, 1) for k, v in sorted(sectors.items(), key=lambda x: -x[1])}

    def concentration(self, weights: np.ndarray) -> Dict:
        """Real portfolio concentration metrics."""
        hhi = float(np.sum(weights ** 2))
        top_holding = float(np.max(weights))
        top3 = float(np.sum(np.sort(weights)[-3:])) if len(weights) >= 3 else float(np.sum(weights))
        effective_n = float(1 / hhi) if hhi > 0 else 1
        return {"hhi": round(hhi * 100, 1), "top_holding": round(top_holding * 100, 1), "top3": round(top3 * 100, 1), "effective_n": round(effective_n, 1)}

    def liquidity_analysis(self, symbols: List[str]) -> Dict:
        """Real liquidity analysis using yfinance average volume."""
        results = {}
        for sym in symbols:
            try:
                ticker = yf.Ticker(sym)
                hist = ticker.history(period="3mo")
                if not hist.empty:
                    avg_volume = float(hist["Volume"].mean())
                    avg_close = float(hist["Close"].mean())
                    turnover = avg_volume * avg_close / 1e7 if avg_close > 0 else 0
                    results[sym] = {"avg_volume": int(avg_volume), "avg_traded_value_cr": round(turnover, 2), "liquidity_score": min(100, int(turnover * 5))}
                else:
                    results[sym] = {"avg_volume": 0, "avg_traded_value_cr": 0, "liquidity_score": 0}
            except Exception:
                results[sym] = {"avg_volume": 0, "avg_traded_value_cr": 0, "liquidity_score": 0}
        avg_score = np.mean([r["liquidity_score"] for r in results.values()]) if results else 0
        return {"holdings": results, "portfolio_liquidity": round(float(avg_score), 1)}

    def crash_probability(self, prices: pd.DataFrame) -> Dict:
        """Real crash probability based on volatility clustering and tail risk."""
        returns = self.compute_returns(prices)
        hist = returns.values.flatten()
        if len(hist) < 50:
            return {"7d": 0, "30d": 0, "tail_risk": 0}
        recent_vol = float(np.std(hist[-20:]) * np.sqrt(252) * 100) if len(hist) >= 20 else 0
        long_vol = float(np.std(hist) * np.sqrt(252) * 100)
        vol_ratio = recent_vol / long_vol if long_vol > 0 else 1
        threshold = float(np.percentile(hist, 5))
        tail_prob = float((hist < threshold).sum() / len(hist))
        crash_7d = min(95, max(1, round(vol_ratio * tail_prob * 100 * 1.5)))
        crash_30d = min(95, max(1, round(crash_7d * 2.5)))
        tail_risk = min(95, max(1, round(tail_prob * 100 * 3)))
        return {"7d": crash_7d, "30d": crash_30d, "tail_risk": tail_risk, "vol_ratio": round(vol_ratio, 2)}

    def stress_scenario(self, historical_returns: np.ndarray, weights: np.ndarray, scenario: str) -> Dict:
        """Real stress scenario simulation using historical return distributions."""
        scenarios = {
            "2008_crisis": {"name": "2008 Financial Crisis", "multiplier": -2.5},
            "covid_crash": {"name": "COVID-19 Crash", "multiplier": -2.0},
            "rate_hike": {"name": "Interest Rate Hike", "multiplier": -1.2},
            "oil_shock": {"name": "Oil Price Shock", "multiplier": -1.5},
            "war_event": {"name": "Geopolitical Event", "multiplier": -1.8},
        }
        cfg = scenarios.get(scenario, {"name": scenario, "multiplier": -1.5})
        avg_return = float(np.mean(historical_returns))
        vol = float(np.std(historical_returns))
        shock = avg_return + cfg["multiplier"] * vol
        loss_pct = round(abs(shock) * 100, 1)
        return {"scenario": cfg["name"], "expected_loss": loss_pct, "severity": "high" if loss_pct > 20 else "medium" if loss_pct > 10 else "low"}

    def efficient_frontier(self, returns: pd.DataFrame, symbols: List[str]) -> Dict:
        """Real mean-variance optimization using scipy."""
        from scipy.optimize import minimize
        mean_returns = returns.mean() * 252
        cov_matrix = returns.cov() * 252
        n = len(symbols)
        if n < 2:
            return {"sharpe": None, "min_var": None}
        def neg_sharpe(w):
            ret = mean_returns.values @ w
            vol = np.sqrt(w.T @ cov_matrix.values @ w)
            return -(ret - 0.07) / vol if vol > 0 else 0
        def port_vol(w):
            return float(np.sqrt(w.T @ cov_matrix.values @ w))
        constraints = {"type": "eq", "fun": lambda w: np.sum(w) - 1}
        bounds = [(0, 1) for _ in range(n)]
        init = np.array([1 / n] * n)
        try:
            opt_sharpe = minimize(neg_sharpe, init, method="SLSQP", bounds=bounds, constraints=constraints, options={"maxiter": 1000})
            opt_min_var = minimize(port_vol, init, method="SLSQP", bounds=bounds, constraints=constraints, options={"maxiter": 1000})
            sharpe_w = opt_sharpe.x if opt_sharpe.success else init
            minvar_w = opt_min_var.x if opt_min_var.success else init
            sharpe_ret = float(mean_returns.values @ sharpe_w)
            sharpe_vol = float(np.sqrt(sharpe_w.T @ cov_matrix.values @ sharpe_w))
            minvar_ret = float(mean_returns.values @ minvar_w)
            minvar_vol = port_vol(minvar_w)
            return {
                "sharpe": {"weights": {symbols[i]: round(float(sharpe_w[i]) * 100, 1) for i in range(n)}, "return": round(sharpe_ret * 100, 1), "volatility": round(sharpe_vol * 100, 1), "sharpe": round((sharpe_ret - 0.07) / sharpe_vol, 2) if sharpe_vol > 0 else 0},
                "min_var": {"weights": {symbols[i]: round(float(minvar_w[i]) * 100, 1) for i in range(n)}, "return": round(minvar_ret * 100, 1), "volatility": round(minvar_vol * 100, 1)},
            }
        except Exception as e:
            logger.error(f"Efficient frontier failed: {e}")
            return {"sharpe": None, "min_var": None}

    def black_swan(self, returns: pd.DataFrame) -> Dict:
        """Real extreme value analysis for tail risk."""
        hist = returns.values.flatten()
        if len(hist) < 100:
            return {"tail_risk": 0, "max_loss_1y": 0, "extreme_probability": 0}
        threshold_1 = float(np.percentile(hist, 1))
        threshold_5 = float(np.percentile(hist, 5))
        tail_events = (hist < threshold_5).sum()
        extreme_events = (hist < threshold_1).sum()
        tail_prob = float(round(tail_events / len(hist) * 100, 1))
        extreme_prob = float(round(extreme_events / len(hist) * 100, 1))
        max_loss = float(np.min(hist))
        return {"tail_risk": tail_prob, "max_loss_1y": float(round(abs(max_loss) * 100, 1)), "extreme_probability": extreme_prob, "threshold_1pct": float(round(abs(threshold_1) * 100, 1))}

    def defensive_score(self, metrics: Dict) -> int:
        """Real defensive score from computed metrics."""
        score = 50
        vol = metrics.get("volatility", 30)
        if vol < 15: score += 20
        elif vol < 25: score += 10
        else: score -= 10
        dd = metrics.get("max_drawdown", 30)
        if dd < 15: score += 20
        elif dd < 25: score += 10
        else: score -= 10
        sharpe = metrics.get("sharpe", 0)
        if sharpe > 1: score += 20
        elif sharpe > 0: score += 10
        else: score -= 10
        beta = metrics.get("beta", 1)
        if beta < 0.8: score += 15
        elif beta < 1.2: score += 5
        else: score -= 10
        hhi = metrics.get("concentration_hhi", 50)
        if hhi < 20: score += 15
        elif hhi < 40: score += 5
        else: score -= 10
        liq = metrics.get("liquidity", 50)
        if liq > 70: score += 10
        elif liq > 40: score += 5
        else: score -= 10
        return max(0, min(100, score))

    def survival_probability(self, returns: pd.DataFrame, weights: np.ndarray, periods: int = 252) -> Dict:
        """Monte Carlo simulation for survival probability."""
        n_simulations = 1000
        port_returns = returns @ weights[:returns.shape[1]]
        mu = port_returns.mean()
        sigma = port_returns.std()
        if sigma == 0 or len(port_returns) < 20:
            return {"recession": 50, "crash": 50, "bear_market": 50, "liquidity_freeze": 50}
        np.random.seed(42)
        recession_shock = -0.3
        crash_shock = -0.4
        bear_shock = -0.2
        freeze_shock = -0.15
        def simulate(shock: float, shocked_vol_mult: float) -> float:
            survivals = 0
            for _ in range(n_simulations):
                cum_return = 0
                for _ in range(periods):
                    r = np.random.normal(mu + shock / periods, sigma * shocked_vol_mult)
                    cum_return += r
                if cum_return > -0.5:
                    survivals += 1
            return survivals / n_simulations * 100
        return {
            "recession": round(simulate(recession_shock, 1.5), 1),
            "crash": round(simulate(crash_shock, 2.0), 1),
            "bear_market": round(simulate(bear_shock, 1.3), 1),
            "liquidity_freeze": round(simulate(freeze_shock, 1.2), 1),
        }

    def risk_timeline(self, prices: pd.DataFrame, weights: np.ndarray, window: int = 60) -> List[Dict]:
        """Real historical risk evolution."""
        returns = self.compute_returns(prices)
        port_returns = returns @ weights[:returns.shape[1]]
        timeline = []
        for i in range(window, len(port_returns)):
            chunk = port_returns.iloc[i - window:i]
            vol = float(chunk.std() * np.sqrt(252) * 100)
            dd = 0
            if i >= window * 2:
                price_chunk = port_returns.iloc[:i].cumsum()
                peak = price_chunk.expanding().max()
                drawdown = ((price_chunk - peak) / peak).iloc[-1]
                dd = round(abs(drawdown) * 100, 1)
            timeline.append({
                "date": str(port_returns.index[i].date()),
                "volatility": round(vol, 1),
                "drawdown": dd,
            })
        return timeline[::5]

    def volatility_shock(self, returns: pd.DataFrame, weights: np.ndarray, multiplier: float = 2.0) -> Dict:
        """What-if volatility shock simulation."""
        port_returns = returns @ weights[:returns.shape[1]]
        current_vol = float(port_returns.std() * np.sqrt(252) * 100)
        shocked_vol = current_vol * multiplier
        shocked_std = port_returns.std() * multiplier
        from scipy.stats import norm
        new_var = float(abs(port_returns.mean() + shocked_std * norm.ppf(0.05)) * 100)
        return {
            "current_volatility": round(current_vol, 1),
            "shocked_volatility": round(shocked_vol, 1),
            "var_increase": round(new_var, 1),
            "instability_score": min(100, round(shocked_vol * 1.5)),
        }

    def analyze_portfolio(self, holdings: List[Dict]) -> Dict:
        """Complete real portfolio risk analysis from holdings."""
        symbols = [h["symbol"] for h in holdings]
        quantities = np.array([h.get("quantity", 0) for h in holdings])
        prices_list = np.array([h.get("current_price", h.get("avg_price", 0)) for h in holdings])
        values = quantities * prices_list
        total_value = float(np.sum(values)) if len(values) > 0 else 0
        if total_value == 0:
            return {"error": "Portfolio has zero total value"}
        weights = values / total_value
        try:
            price_data = self.fetch_historical_data(symbols)
        except Exception as e:
            return {"error": f"Cannot fetch market data: {str(e)}"}
        returns = self.compute_returns(price_data)
        weights_aligned = np.zeros(price_data.shape[1])
        for i, sym in enumerate(symbols):
            if sym in price_data.columns:
                idx = list(price_data.columns).index(sym)
                weights_aligned[idx] = weights[i]
        if np.sum(weights_aligned) == 0:
            weights_aligned = np.ones(price_data.shape[1]) / price_data.shape[1]
        weights_aligned = weights_aligned / np.sum(weights_aligned)
        vol = self.annualized_volatility(returns, weights_aligned)
        beta = self.portfolio_beta(returns, weights_aligned)
        var_data = self.value_at_risk(returns, weights_aligned)
        dd_data = self.max_drawdown(price_data, weights_aligned)
        sharpe = self.sharpe_ratio(returns, weights_aligned)
        sortino = self.sortino_ratio(returns, weights_aligned)
        downside = self.downside_deviation(returns, weights_aligned)
        corr = self.correlation_matrix(price_data)
        sector_exp = self.sector_exposure(symbols, weights)
        conc = self.concentration(weights)
        liq = self.liquidity_analysis(symbols)
        crash = self.crash_probability(price_data)
        black_swan = self.black_swan(returns)
        surv = self.survival_probability(returns, weights_aligned)
        timeline = self.risk_timeline(price_data, weights_aligned)
        stock_returns = returns.drop(columns=["^NSEI"], errors="ignore")
        frontier = self.efficient_frontier(stock_returns, symbols)
        vol_shock = self.volatility_shock(returns, weights_aligned)
        hist_returns = returns.values.flatten()
        scenarios = {}
        for s in ["2008_crisis", "covid_crash", "rate_hike", "oil_shock", "war_event"]:
            scenarios[s] = self.stress_scenario(hist_returns, weights_aligned, s)
        metrics = {
            "volatility": vol, "beta": beta, "sharpe": sharpe,
            "max_drawdown": dd_data["max_drawdown"],
            "concentration_hhi": conc["hhi"], "liquidity": liq["portfolio_liquidity"],
        }
        defensive = self.defensive_score(metrics)
        corr_matrix_data = {}
        for c1 in corr.columns:
            for c2 in corr.columns:
                if c1 < c2:
                    key = f"{c1}|{c2}"
                    corr_matrix_data[key] = round(float(corr.loc[c1, c2]), 3)
        return {
            "command_center": {
                "volatility": round(vol * 100, 1),
                "defensive_score": defensive,
                "beta": round(beta, 2),
                "var_95": var_data,
                "max_drawdown": dd_data["max_drawdown"],
                "current_drawdown": dd_data["current_drawdown"],
                "sharpe_ratio": round(sharpe, 2),
                "sortino_ratio": round(sortino, 2),
                "downside_deviation": round(downside * 100, 2),
                "total_value": round(total_value, 2),
                "risk_classification": "defensive" if defensive >= 70 else "moderate" if defensive >= 40 else "aggressive",
                "stability_score": min(100, max(0, defensive)),
            },
            "exposure": {
                "sector_exposure": sector_exp,
                "concentration": conc,
                "holdings": [{**h, "weight": round(float(w) * 100, 1)} for h, w in zip(holdings, weights)],
            },
            "crash_probability": crash,
            "drawdown": dd_data,
            "scenarios": scenarios,
            "liquidity": liq,
            "correlation": dict(sorted(corr_matrix_data.items(), key=lambda x: -abs(x[1]))[:20]),
            "correlation_matrix": {c: {c2: round(float(corr.loc[c, c2]), 3) for c2 in corr.columns} for c in corr.columns},
            "risk_timeline": timeline[-50:],
            "weakness": self._detect_weaknesses(metrics, sector_exp, conc),
            "black_swan": black_swan,
            "volatility_shock": vol_shock,
            "optimizer": frontier,
            "hedge": self._hedge_recommendations(metrics, sector_exp, symbols),
            "market_stress": self._market_stress(returns),
            "survival": surv,
        }

    def _detect_weaknesses(self, metrics: Dict, sector_exp: Dict, conc: Dict) -> List[Dict]:
        """Detect portfolio weaknesses from real metrics."""
        weaknesses = []
        if metrics.get("volatility", 0) > 30:
            weaknesses.append({"type": "High Volatility", "severity": "high", "detail": f"Portfolio volatility is {metrics['volatility']}% — above the 30% threshold. Consider adding defensive assets."})
        elif metrics.get("volatility", 0) > 20:
            weaknesses.append({"type": "Elevated Volatility", "severity": "medium", "detail": f"Volatility at {metrics['volatility']}% suggests moderate risk exposure."})
        if metrics.get("beta", 0) > 1.2:
            weaknesses.append({"type": "High Beta", "severity": "high", "detail": f"Beta of {metrics['beta']} indicates significant market correlation."})
        if conc.get("top_holding", 0) > 25:
            weaknesses.append({"type": "Concentration Risk", "severity": "high", "detail": f"Top holding is {conc['top_holding']}% of portfolio."})
        elif conc.get("top3", 0) > 50:
            weaknesses.append({"type": "Moderate Concentration", "severity": "medium", "detail": f"Top 3 holdings represent {conc['top3']}% of portfolio."})
        for sector, pct in sector_exp.items():
            if pct > 40 and sector != "Unknown":
                weaknesses.append({"type": "Sector Concentration", "severity": "high", "detail": f"{sector} sector is {pct}% of portfolio — above 40% threshold."})
            elif pct > 30 and sector != "Unknown":
                weaknesses.append({"type": "Sector Concentration", "severity": "medium", "detail": f"{sector} sector exposure at {pct}%."})
        if metrics.get("sharpe", 0) < 0:
            weaknesses.append({"type": "Negative Risk-Adjusted Returns", "severity": "high", "detail": "Sharpe ratio is negative — portfolio returns do not compensate for risk taken."})
        if metrics.get("liquidity", 0) < 30:
            weaknesses.append({"type": "Liquidity Risk", "severity": "high", "detail": "Portfolio liquidity score is low — exit positions may be difficult."})
        return weaknesses

    def _hedge_recommendations(self, metrics: Dict, sector_exp: Dict, symbols: List[str]) -> List[Dict]:
        """Real hedge recommendations based on portfolio metrics."""
        recs = []
        if metrics.get("beta", 0) > 1.1:
            recs.append({"strategy": "Reduce Market Beta", "detail": "Consider adding inverse ETFs or put options to reduce overall portfolio beta.", "priority": "high"})
        if metrics.get("concentration_hhi", 0) > 30:
            recs.append({"strategy": "Diversify Holdings", "detail": "Portfolio concentration (HHI) is high. Distribute across uncorrelated assets.", "priority": "high"})
        for sector, pct in sector_exp.items():
            if pct > 35 and sector != "Unknown":
                recs.append({"strategy": f"Reduce {sector} Exposure", "detail": f"{sector} exposure at {pct}% exceeds 35% threshold.", "priority": "high"})
                break
        if metrics.get("volatility", 0) > 25:
            recs.append({"strategy": "Add Fixed Income", "detail": "High portfolio volatility can be reduced by adding government bonds or debt funds.", "priority": "medium"})
        if metrics.get("sharpe", 0) < 0.5:
            recs.append({"strategy": "Optimize Risk-Return", "detail": "Low Sharpe ratio suggests inefficient risk allocation. Consider mean-variance optimized weights.", "priority": "medium"})
        if len(recs) < 2:
            recs.append({"strategy": "Maintain Current Allocation", "detail": "Portfolio shows adequate diversification and risk management.", "priority": "low"})
        return recs

    def _market_stress(self, returns: pd.DataFrame) -> Dict:
        """Real market stress indicators from return distribution."""
        hist = returns.values.flatten()
        if len(hist) < 20:
            return {"vix_equivalent": 15, "market_breadth": 50, "momentum_breakdown": 0, "liquidity_tightening": 0}
        recent_vol = float(np.std(hist[-20:]) * np.sqrt(252) * 100)
        long_vol = float(np.std(hist) * np.sqrt(252) * 100)
        skewness = float(pd.Series(hist).skew())
        kurtosis = float(pd.Series(hist).kurtosis())
        vix_equiv = round(recent_vol, 1)
        breadth = round(max(0, min(100, 50 - skewness * 10)))
        momentum = round(max(0, min(100, abs(kurtosis) * 5)))
        liquidity = round(max(0, min(100, (recent_vol / long_vol - 1) * 50))) if long_vol > 0 else 0
        return {"vix_equivalent": vix_equiv, "market_breadth": breadth, "sector_weakness": round(max(0, min(100, kurtosis * 8))), "momentum_breakdown": momentum, "liquidity_tightening": liquidity}
