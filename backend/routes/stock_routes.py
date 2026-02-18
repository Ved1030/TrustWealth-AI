# backend/routes/stock_routes.py

from fastapi import APIRouter, HTTPException
from concurrent.futures import ThreadPoolExecutor, as_completed
import yfinance as yf

from backend.services.stock_service import service
from utils.logger import LoggerManager


# =====================================================
# LOGGER
# =====================================================

logger = LoggerManager.get_logger("StockRoutes")


# =====================================================
# ROUTER
# =====================================================

router = APIRouter(
    prefix="/stock",
    tags=["Stock"]
)


# =====================================================
# NSE TOP STOCKS LIST
# =====================================================

SYMBOLS = [
    "RELIANCE.NS","TCS.NS","INFY.NS","HDFCBANK.NS","ICICIBANK.NS",
    "LT.NS","SBIN.NS","ITC.NS","HCLTECH.NS","AXISBANK.NS",
    "KOTAKBANK.NS","ASIANPAINT.NS","MARUTI.NS","SUNPHARMA.NS",
    "TITAN.NS","ULTRACEMCO.NS","BAJFINANCE.NS","WIPRO.NS",
    "ONGC.NS","NTPC.NS","POWERGRID.NS","ADANIENT.NS","ADANIPORTS.NS"
]


# =====================================================
# SAFE PRICE FETCH
# =====================================================

def fetch_one(symbol: str):

    try:

        df = service.fetch_stock(symbol)

        if df is None or df.empty or len(df) < 2:
            return None

        latest_close = df["close"].iloc[-1]
        prev_close = df["close"].iloc[-2]

        price = float(latest_close)
        prev_price = float(prev_close)

        change_percent = ((price - prev_price) / prev_price) * 100

        return {
            "symbol": symbol.replace(".NS", ""),
            "price": round(price, 2),
            "change_percent": round(change_percent, 2)
        }

    except Exception as e:

        logger.error(f"Ticker error for {symbol}: {str(e)}")

        return None


# =====================================================
# MARKET TICKER ENDPOINT
# =====================================================

@router.get("/ticker")
def get_market_ticker():

    try:

        result = []

        with ThreadPoolExecutor(max_workers=10) as executor:

            futures = [
                executor.submit(fetch_one, symbol)
                for symbol in SYMBOLS
            ]

            for future in as_completed(futures):

                data = future.result()

                if data:
                    result.append(data)

        return {
            "success": True,
            "data": result
        }

    except Exception as e:

        logger.error(f"Ticker fetch failed: {str(e)}")

        raise HTTPException(
            status_code=500,
            detail=f"Ticker fetch failed: {str(e)}"
        )


# =====================================================
# STOCK HISTORY ENDPOINT
# =====================================================

@router.get("/history/{symbol}")
def get_stock_history(symbol: str):

    try:

        logger.info(f"Stock history requested for {symbol}")

        stock = yf.Ticker(symbol)

        df = stock.history(period="6mo")

        if df is None or df.empty:

            return {
                "success": True,
                "data": []
            }

        history = []

        for index, row in df.iterrows():

            history.append({
                "date": index.strftime("%Y-%m-%d"),
                "price": float(row["Close"])
            })

        return {
            "success": True,
            "data": history
        }

    except Exception as e:

        logger.error(f"History fetch failed for {symbol}: {str(e)}")

        raise HTTPException(
            status_code=500,
            detail=f"History fetch failed: {str(e)}"
        )
