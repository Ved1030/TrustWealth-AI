import numpy as np
import pandas as pd
from typing import Optional, Dict, Tuple
from data_layer.stock_fetcher import fetcher
from data_layer.symbol_resolver import SymbolResolver
from utils.logger import LoggerManager

logger = LoggerManager.get_logger("TrustComparisonService")

COMPANY_NAMES: Dict[str, str] = {
    "RELIANCE": "Reliance Industries", "TCS": "Tata Consultancy Services",
    "INFY": "Infosys", "HDFCBANK": "HDFC Bank", "ICICIBANK": "ICICI Bank",
    "SBIN": "State Bank of India", "BHARTIARTL": "Bharti Airtel",
    "ITC": "ITC Limited", "LT": "Larsen & Toubro", "AXISBANK": "Axis Bank",
    "KOTAKBANK": "Kotak Mahindra Bank", "MARUTI": "Maruti Suzuki",
    "SUNPHARMA": "Sun Pharma", "TITAN": "Titan Company",
    "BAJFINANCE": "Bajaj Finance", "WIPRO": "Wipro", "ONGC": "ONGC",
    "NTPC": "NTPC", "ADANIENT": "Adani Enterprises",
    "ADANIPORTS": "Adani Ports", "BAJAJFINSV": "Bajaj Finserv",
    "HINDUNILVR": "Hindustan Unilever", "TATAMOTORS": "Tata Motors",
    "TATASTEEL": "Tata Steel", "JSWSTEEL": "JSW Steel", "TECHM": "Tech Mahindra",
    "COALINDIA": "Coal India", "DIVISLAB": "Divi's Laboratories",
    "DRREDDY": "Dr. Reddy's Labs", "CIPLA": "Cipla",
    "APOLLOHOSP": "Apollo Hospitals", "EICHERMOT": "Eicher Motors",
    "HEROMOTOCO": "Hero Motocorp", "M&M": "Mahindra & Mahindra",
    "TATACONSUM": "Tata Consumer", "SBILIFE": "SBI Life Insurance",
    "HCLTECH": "HCL Technologies", "BRITANNIA": "Britannia",
    "POWERGRID": "Power Grid Corporation", "ASIANPAINT": "Asian Paints",
    "AAPL": "Apple Inc.", "MSFT": "Microsoft Corporation",
    "GOOGL": "Alphabet Inc.", "AMZN": "Amazon.com",
    "META": "Meta Platforms", "TSLA": "Tesla Inc.",
    "NVDA": "NVIDIA Corporation", "NFLX": "Netflix Inc.",
    "BTC-USD": "Bitcoin", "ETH-USD": "Ethereum",
}


class TrustComparisonService:
    def __init__(self):
        self._df_cache: Dict[str, Optional[pd.DataFrame]] = {}

    def _resolve_symbol(self, raw: str) -> str:
        return SymbolResolver.resolve(raw.strip().upper())

    def _get_display_name(self, raw: str) -> str:
        key = raw.strip().upper()
        resolved = self._resolve_symbol(raw)
        base = resolved.replace(".NS", "").replace(".BO", "").replace("-USD", "")
        return COMPANY_NAMES.get(base, COMPANY_NAMES.get(resolved, COMPANY_NAMES.get(key, resolved)))

    def _get_historical_data(self, symbol: str, period: str = "1y", interval: str = "1d") -> Optional[pd.DataFrame]:
        cache_key = f"{symbol}:{period}:{interval}"
        if cache_key in self._df_cache:
            return self._df_cache[cache_key]
        try:
            df = fetcher.fetch_stock_data(symbol, period=period, interval=interval)
            if df is not None and len(df) > 5:
                self._df_cache[cache_key] = df
                return df
        except Exception as e:
            logger.warning(f"fetch_stock_data failed for {symbol} ({period}): {e}")
        try:
            import yfinance as yf
            resolved = self._resolve_symbol(symbol)
            ticker = yf.Ticker(resolved)
            df = ticker.history(period=period, interval=interval, auto_adjust=True)
            if df is not None and not df.empty:
                if "Close" in df.columns or "close" in df.columns:
                    df = df.reset_index()
                    rename_map = {
                        "Date": "date", "Open": "open", "High": "high",
                        "Low": "low", "Close": "close", "Volume": "volume",
                        "Datetime": "date",
                    }
                    df.rename(columns={k: v for k, v in rename_map.items() if k in df.columns}, inplace=True)
                    cols = [c for c in ["date", "open", "high", "low", "close", "volume"] if c in df.columns]
                    if "close" in cols and df["close"].notna().sum() > 5:
                        self._df_cache[cache_key] = df[cols]
                        return df[cols]
        except Exception as e2:
            logger.warning(f"Direct yfinance fallback failed for {symbol}: {e2}")
        self._df_cache[cache_key] = None
        return None

    def _get_company_info(self, symbol: str) -> Dict[str, str]:
        resolved = self._resolve_symbol(symbol)
        try:
            import yfinance as yf
            ticker = yf.Ticker(resolved)
            info = ticker.info or {}
            name = info.get("longName") or info.get("shortName") or info.get("symbol", resolved)
            if name:
                return {"name": str(name)}
        except Exception:
            pass
        base = resolved.replace(".NS", "").replace(".BO", "").replace("-USD", "")
        return {"name": COMPANY_NAMES.get(base, resolved)}

    def _compute_scores(self, symbol: str) -> Dict[str, float]:
        df = self._get_historical_data(symbol, "max", "1d")
        if df is None or len(df) < 10:
            df = self._get_historical_data(symbol, "2y", "1d")
        if df is None or len(df) < 10:
            df = self._get_historical_data(symbol, "1y", "1d")
        if df is None or len(df) < 5:
            df = self._get_historical_data(symbol, "6mo", "1d")
        if df is None or len(df) < 5:
            df = self._get_historical_data(symbol, "3mo", "1d")
        if df is None or len(df) < 5:
            logger.warning(f"Insufficient data for {symbol}, returning neutral scores")
            return self._neutral_scores()

        prices = df["close"].values.astype(np.float64)
        prices_3y = prices

        returns = np.diff(prices) / prices[:-1]
        returns = returns[~np.isnan(returns) & ~np.isinf(returns)]

        if len(returns) < 3:
            return self._neutral_scores()

        vol = float(np.std(returns)) * np.sqrt(252)
        vol_score = max(0.0, min(100.0, 100.0 - vol * 120.0))

        rf_daily = 0.05 / 252
        excess = returns - rf_daily
        sharpe = float(np.mean(excess) / np.std(returns) * np.sqrt(252)) if np.std(returns) > 1e-10 else 0.0
        sharpe_score = max(0.0, min(100.0, (sharpe + 1.5) * 33.0))

        peak = np.maximum.accumulate(prices_3y)
        dd = (prices_3y - peak) / peak
        max_dd = float(np.min(dd))
        dd_score = max(0.0, min(100.0, 100.0 + max_dd * 120.0))

        total_return = float((prices[-1] - prices[0]) / prices[0]) if len(prices) > 1 else 0.0
        return_score = max(0.0, min(100.0, 50.0 + total_return * 150.0))

        n_3m = min(63, max(1, len(prices) - 1))
        mom = float((prices[-1] - prices[-n_3m]) / prices[-n_3m]) if len(prices) > n_3m else 0.0
        mom_score = max(0.0, min(100.0, 50.0 + mom * 200.0))

        consistency = 1.0 / (1.0 + float(np.std(returns)) * 8.0)
        consistency_score = max(0.0, min(100.0, consistency * 100.0))

        pos_days = float(np.sum(returns > 0)) / max(len(returns), 1)
        pos_day_score = pos_days * 100.0

        if len(prices) > 200:
            ma50 = float(np.mean(prices[-50:]))
            ma200 = float(np.mean(prices[-200:]))
            if prices[-1] > ma50 > ma200:
                ma_score = 80.0
            elif prices[-1] > ma50:
                ma_score = 60.0
            elif prices[-1] > ma200:
                ma_score = 45.0
            else:
                ma_score = 30.0
        elif len(prices) > 50:
            ma50 = float(np.mean(prices[-50:]))
            ma20 = float(np.mean(prices[-20:]))
            if prices[-1] > ma20 > ma50:
                ma_score = 75.0
            elif prices[-1] > ma20:
                ma_score = 55.0
            else:
                ma_score = 35.0
        else:
            ma_score = 50.0

        skew = float(np.mean((returns - np.mean(returns)) ** 3) / (np.std(returns) ** 3)) if np.std(returns) > 1e-10 else 0.0
        skew_score = max(0.0, min(100.0, 100.0 - abs(skew) * 12.0))

        extreme_days = float(np.sum(np.abs(returns) > 0.05)) / max(len(returns), 1)
        abnormal_score = max(0.0, min(100.0, 100.0 - extreme_days * 400.0))

        if "volume" in df.columns:
            volume = df["volume"].values.astype(np.float64)
            vol_returns = np.diff(volume) / (volume[:-1] + 1)
            vol_returns = vol_returns[~np.isnan(vol_returns) & ~np.isinf(vol_returns)]
            vol_stability = 1.0 / (1.0 + float(np.std(vol_returns)) * 2.0) if len(vol_returns) > 3 else 0.5
            volume_stability_score = max(0.0, min(100.0, vol_stability * 100.0))
        else:
            volume_stability_score = 50.0

        downside_returns = returns[returns < 0]
        downside_dev = float(np.std(downside_returns)) * np.sqrt(252) if len(downside_returns) > 2 else vol
        downside_score = max(0.0, min(100.0, 100.0 - downside_dev * 100.0))

        recovery = float((prices[-1] - prices_3y[0]) / prices_3y[0]) if len(prices_3y) > 1 else 0.0
        recovery_score = max(0.0, min(100.0, 50.0 + recovery * 100.0))

        trust_score = int(round(
            vol_score * 0.20 + sharpe_score * 0.20 + dd_score * 0.20 +
            return_score * 0.20 + consistency_score * 0.20
        ))

        governance = int(round(
            consistency_score * 0.30 + vol_score * 0.30 +
            dd_score * 0.20 + pos_day_score * 0.20
        ))

        earnings_quality = int(round(
            return_score * 0.25 + mom_score * 0.25 +
            consistency_score * 0.25 + pos_day_score * 0.25
        ))

        inst_confidence = int(round(
            vol_score * 0.25 + consistency_score * 0.25 +
            dd_score * 0.20 + sharpe_score * 0.15 +
            volume_stability_score * 0.15
        ))

        crisis_survival = int(round(
            dd_score * 0.35 + vol_score * 0.20 +
            sharpe_score * 0.15 + downside_score * 0.15 +
            recovery_score * 0.15
        ))

        manipulation_risk = int(round(
            abnormal_score * 0.25 + skew_score * 0.25 +
            vol_score * 0.20 + consistency_score * 0.15 +
            volume_stability_score * 0.15
        ))

        transparency = int(round(
            consistency_score * 0.30 + vol_score * 0.25 +
            pos_day_score * 0.20 + abnormal_score * 0.25
        ))

        ai_confidence = int(round(
            ma_score * 0.30 + mom_score * 0.25 +
            sharpe_score * 0.20 + vol_score * 0.25
        ))

        financial_strength = int(round(
            vol_score * 0.25 + dd_score * 0.25 +
            return_score * 0.25 + consistency_score * 0.25
        ))

        return {
            "trustScore": trust_score,
            "governance": governance,
            "earningsQuality": earnings_quality,
            "instConfidence": inst_confidence,
            "crisisSurvival": crisis_survival,
            "manipulationRisk": manipulation_risk,
            "transparency": transparency,
            "aiConfidence": ai_confidence,
            "financialStrength": financial_strength,
        }

    def _neutral_scores(self) -> Dict[str, float]:
        return {
            "trustScore": 50, "governance": 50, "earningsQuality": 50,
            "instConfidence": 50, "crisisSurvival": 50, "manipulationRisk": 50,
            "transparency": 50, "aiConfidence": 50, "financialStrength": 50,
        }

    def _generate_summary(self, symbol_a: str, symbol_b: str,
                          scores_a: Dict, scores_b: Dict) -> Tuple[str, str]:
        metric_labels = {
            "trustScore": "Trust Score", "governance": "governance",
            "earningsQuality": "earnings quality",
            "instConfidence": "institutional confidence",
            "crisisSurvival": "crisis resilience",
            "manipulationRisk": "manipulation resistance",
            "transparency": "transparency",
            "aiConfidence": "AI confidence",
            "financialStrength": "financial strength",
        }
        a_wins, b_wins = [], []
        for key, label in metric_labels.items():
            if scores_a[key] > scores_b[key]:
                a_wins.append(label)
            elif scores_b[key] > scores_a[key]:
                b_wins.append(label)

        total_a = sum(scores_a.values())
        total_b = sum(scores_b.values())
        winner = symbol_a if total_a >= total_b else symbol_b

        parts = []
        if a_wins:
            parts.append(f"{symbol_a} leads in {', '.join(a_wins[:3])}")
        if a_wins and b_wins:
            parts[-1] += ","
        if b_wins:
            conjunction = "while" if a_wins else ""
            parts.append(f"{conjunction} {symbol_b} excels in {', '.join(b_wins[:3])}".strip())

        summary = " ".join(parts).strip()
        if not summary:
            summary = f"Both {symbol_a} and {symbol_b} show comparable trust metrics"
        summary = summary.rstrip(",") + "."

        return winner, summary

    def compare(self, symbol_a: str, symbol_b: str) -> Dict:
        try:
            resolved_a = self._resolve_symbol(symbol_a)
            resolved_b = self._resolve_symbol(symbol_b)
            info_a = self._get_company_info(symbol_a)
            info_b = self._get_company_info(symbol_b)
            name_a = info_a.get("name", self._get_display_name(symbol_a))
            name_b = info_b.get("name", self._get_display_name(symbol_b))

            scores_a = self._compute_scores(resolved_a)
            scores_b = self._compute_scores(resolved_b)

            winner, summary = self._generate_summary(
                symbol_a.upper(), symbol_b.upper(), scores_a, scores_b
            )

            metrics = [
                {"label": "Trust Score", "a": scores_a["trustScore"], "b": scores_b["trustScore"], "higherBetter": True},
                {"label": "Governance", "a": scores_a["governance"], "b": scores_b["governance"], "higherBetter": True},
                {"label": "Earnings Quality", "a": scores_a["earningsQuality"], "b": scores_b["earningsQuality"], "higherBetter": True},
                {"label": "Inst. Confidence", "a": scores_a["instConfidence"], "b": scores_b["instConfidence"], "higherBetter": True},
                {"label": "Crisis Survival", "a": scores_a["crisisSurvival"], "b": scores_b["crisisSurvival"], "higherBetter": True},
                {"label": "Manipulation Risk", "a": scores_a["manipulationRisk"], "b": scores_b["manipulationRisk"], "higherBetter": True},
                {"label": "Transparency", "a": scores_a["transparency"], "b": scores_b["transparency"], "higherBetter": True},
                {"label": "AI Confidence", "a": scores_a["aiConfidence"], "b": scores_b["aiConfidence"], "higherBetter": True},
                {"label": "Financial Strength", "a": scores_a["financialStrength"], "b": scores_b["financialStrength"], "higherBetter": True},
            ]

            return {
                "success": True,
                "data": {
                    "symbolA": symbol_a.upper(),
                    "symbolB": symbol_b.upper(),
                    "nameA": name_a,
                    "nameB": name_b,
                    "winner": winner,
                    "aiSummary": summary,
                    "metrics": metrics,
                },
            }
        except Exception as e:
            logger.error(f"Trust comparison failed: {str(e)}")
            return {
                "success": False,
                "message": f"Failed to compute comparison: {str(e)}",
            }


comparison_service = TrustComparisonService()
