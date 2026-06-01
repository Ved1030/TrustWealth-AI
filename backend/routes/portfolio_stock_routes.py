from fastapi import APIRouter, HTTPException, Query
from backend.services.supabase_service import supabase_service
import yfinance as yf
import math

router = APIRouter(prefix="/portfolio/stock", tags=["Portfolio Stock"])

SYMBOL_MAP = {
    "reliance": "RELIANCE.NS", "ril": "RELIANCE.NS",
    "tcs": "TCS.NS", "infosys": "INFY.NS", "infy": "INFY.NS",
    "hdfc bank": "HDFCBANK.NS", "hdfcbank": "HDFCBANK.NS",
    "icici bank": "ICICIBANK.NS", "icicibank": "ICICIBANK.NS",
    "sbi": "SBIN.NS", "state bank of india": "SBIN.NS",
    "itc": "ITC.NS",
    "hindustan unilever": "HINDUNILVR.NS", "hul": "HINDUNILVR.NS",
    "tata motors": "TATAMOTORS.NS", "tatamotors": "TATAMOTORS.NS",
    "maruti": "MARUTI.NS", "maruti suzuki": "MARUTI.NS",
    "sun pharma": "SUNPHARMA.NS", "sunpharma": "SUNPHARMA.NS",
    "bajaj finance": "BAJFINANCE.NS", "bajfinance": "BAJFINANCE.NS",
    "bharti airtel": "BHARTIARTL.NS", "airtel": "BHARTIARTL.NS",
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

KNOWN_NSE = {
    "RELIANCE", "TCS", "INFY", "HDFCBANK", "ICICIBANK", "SBIN", "ITC",
    "HINDUNILVR", "TATAMOTORS", "MARUTI", "SUNPHARMA", "BAJFINANCE",
    "BHARTIARTL", "ASIANPAINT", "TATASTEEL", "WIPRO", "TECHM",
    "POWERGRID", "NTPC", "KOTAKBANK", "AXISBANK", "NESTLEIND",
    "HCLTECH", "LT", "TITAN", "ULTRACEMCO", "ADANIENT", "ADANIPORTS",
    "BAJAJFINSV", "JSWSTEEL", "INDUSINDBK", "COALINDIA", "GRASIM",
    "DIVISLAB", "DRREDDY", "CIPLA", "APOLLOHOSP", "EICHERMOT",
    "BRITANNIA", "BPCL", "HINDALCO", "SBILIFE", "BAJAJ-AUTO",
    "HEROMOTOCO", "M&M", "SHREECEM", "HDFCLIFE", "TATACONSUM", "UPL", "ONGC",
}


def normalize_symbol(symbol: str) -> str:
    s = symbol.strip().upper()
    if s.endswith(".NS") or s.endswith(".BO"):
        return s
    for name, sym in SYMBOL_MAP.items():
        if name.upper() == s or name.upper().replace(" ", "") == s:
            return sym
    if s in KNOWN_NSE:
        return s + ".NS"
    return s


@router.get("/{symbol}")
def get_portfolio_stock(symbol: str, user_id: str = Query(...)):
    try:
        resolved = normalize_symbol(symbol)
        ticker = yf.Ticker(resolved)
        info = {}
        try:
            info = ticker.info or {}
        except Exception:
            pass

        price = None
        prev_close = None
        try:
            fast = ticker.fast_info
            for key in ("lastPrice", "last_price", "regularMarketPrice", "regular_market_price"):
                try:
                    v = fast.get(key) if hasattr(fast, "get") else getattr(fast, key, None)
                    if v is not None:
                        fv = float(v)
                        if fv > 0 and not math.isnan(fv) and not math.isinf(fv):
                            price = fv
                            break
                except Exception:
                    continue
            for key in ("regularMarketPreviousClose", "previousClose", "previous_close"):
                try:
                    v = fast.get(key) if hasattr(fast, "get") else getattr(fast, key, None)
                    if v is not None:
                        fv = float(v)
                        if fv > 0 and not math.isnan(fv) and not math.isinf(fv):
                            prev_close = fv
                            break
                except Exception:
                    continue
        except Exception:
            pass

        if price is None:
            try:
                df = ticker.history(period="2d")
                if df is not None and not df.empty:
                    close_col = next((c for c in ("Close", "close", "Adj Close") if c in df.columns), None)
                    if close_col:
                        price = float(df[close_col].iloc[-1])
                        if len(df) >= 2:
                            prev_close = float(df[close_col].iloc[-2])
            except Exception:
                pass

        if price is None or price <= 0:
            price = info.get("currentPrice") or info.get("regularMarketPrice") or info.get("previousClose") or 0
            prev_close = info.get("previousClose") or price

        change = round(price - prev_close, 2) if (price is not None and prev_close is not None) else 0
        change_pct = round((change / prev_close * 100), 2) if (prev_close and prev_close != 0) else 0

        # Fetch user position
        portfolio = supabase_service.get_latest_user_portfolio(user_id)
        user_holding = None
        portfolio_total = 0
        all_holdings = []
        weight = 0

        if portfolio:
            portfolio_id = portfolio["id"]
            all_holdings = supabase_service.get_holdings(portfolio_id)
            for h in all_holdings:
                if h.get("symbol", "").upper() == symbol.upper():
                    user_holding = h
                    break
            if all_holdings:
                portfolio_total = sum(
                    float(h.get("quantity", 0)) * float(h.get("avg_price", 0))
                    for h in all_holdings
                )

        investment = 0
        current_value = 0
        holding_pnl = 0
        holding_pnl_pct = 0

        if user_holding:
            qty = float(user_holding.get("quantity", 0))
            avg_px = float(user_holding.get("avg_price", 0))
            investment = qty * avg_px
            current_value = qty * price if price else investment
            holding_pnl = current_value - investment
            holding_pnl_pct = round((holding_pnl / investment * 100), 2) if investment > 0 else 0
            if portfolio_total > 0:
                weight = round((investment / portfolio_total) * 100, 2)

        # Fundamentals
        fundamentals = {
            "market_cap": info.get("marketCap") or info.get("market_cap"),
            "pe_ratio": info.get("trailingPE") or info.get("forwardPE"),
            "eps": info.get("trailingEps") or info.get("epsTrailingTwelveMonths"),
            "roe": None,
            "debt_to_equity": info.get("debtToEquity"),
            "revenue": info.get("totalRevenue"),
            "revenue_growth": info.get("revenueGrowth"),
            "profit_margins": info.get("profitMargins"),
            "operating_margins": info.get("operatingMargins"),
            "dividend_yield": info.get("dividendYield"),
            "beta": info.get("beta"),
            "fifty_two_high": info.get("fiftyTwoWeekHigh"),
            "fifty_two_low": info.get("fiftyTwoWeekLow"),
            "sector": info.get("sector"),
            "industry": info.get("industry"),
            "long_business_summary": info.get("longBusinessSummary"),
            "company_name": info.get("longName") or info.get("shortName") or symbol,
            "book_value": info.get("bookValue"),
            "price_to_book": info.get("priceToBook"),
            "return_on_equity": info.get("returnOnEquity"),
            "earnings_growth": info.get("earningsGrowth"),
            "debt_to_equity": info.get("debtToEquity"),
            "held_percent_institutions": info.get("heldPercentInstitutions"),
            "held_percent_insiders": info.get("heldPercentInsiders"),
        }

        # Normalize ROE
        if fundamentals["return_on_equity"] is not None:
            fundamentals["roe"] = round(fundamentals["return_on_equity"] * 100, 2)
            fundamentals["return_on_equity"] = round(fundamentals["return_on_equity"] * 100, 2)

        # Normalize percentages
        if fundamentals["revenue_growth"] is not None:
            fundamentals["revenue_growth"] = round(fundamentals["revenue_growth"] * 100, 2)
        if fundamentals["earnings_growth"] is not None:
            fundamentals["earnings_growth"] = round(fundamentals["earnings_growth"] * 100, 2)
        if fundamentals["profit_margins"] is not None:
            fundamentals["profit_margins"] = round(fundamentals["profit_margins"] * 100, 2)
        if fundamentals["dividend_yield"] is not None:
            fundamentals["dividend_yield"] = round(fundamentals["dividend_yield"] * 100, 2)
        if fundamentals["held_percent_institutions"] is not None:
            fundamentals["held_percent_institutions"] = round(fundamentals["held_percent_institutions"] * 100, 2)
        if fundamentals["held_percent_insiders"] is not None:
            fundamentals["held_percent_insiders"] = round(fundamentals["held_percent_insiders"] * 100, 2)

        # Compute sector exposure for this stock's sector
        sector_exposure = 0
        sector_name = fundamentals.get("sector") or (user_holding.get("sector") if user_holding else None)
        if sector_name and all_holdings:
            sector_total = sum(
                float(h.get("quantity", 0)) * float(h.get("avg_price", 0))
                for h in all_holdings
                if h.get("sector", "").upper() == sector_name.upper()
            )
            if portfolio_total > 0:
                sector_exposure = round((sector_total / portfolio_total) * 100, 2)

        return {
            "success": True,
            "data": {
                "symbol": symbol.upper(),
                "company_name": fundamentals["company_name"],
                "sector": sector_name,
                "industry": fundamentals["industry"],
                "price": round(price, 2) if price else None,
                "change": change,
                "change_percent": change_pct,
                "fundamentals": fundamentals,
                "user_position": {
                    "has_position": user_holding is not None,
                    "quantity": float(user_holding.get("quantity", 0)) if user_holding else 0,
                    "avg_price": float(user_holding.get("avg_price", 0)) if user_holding else 0,
                    "current_price": round(price, 2) if price else 0,
                    "investment": round(investment, 2),
                    "current_value": round(current_value, 2),
                    "pnl": round(holding_pnl, 2),
                    "pnl_percent": holding_pnl_pct,
                    "weight": weight,
                    "sector_exposure": sector_exposure,
                    "purchase_date": user_holding.get("purchase_date") if user_holding else None,
                    "notes": user_holding.get("notes", "") if user_holding else "",
                },
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
