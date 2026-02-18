import re
from typing import List

def validate_stock_symbol(symbol: str) -> bool:
    """
    Validates stock symbols.

    Supports:
    US stocks: AAPL, TSLA
    Indian NSE: RELIANCE.NS, TCS.NS
    Indian BSE: RELIANCE.BO
    Crypto (optional): BTC-USD
    """

    if symbol is None:
        raise ValueError("Stock symbol cannot be None")

    symbol = symbol.strip().upper()

    # Regex allows:
    # AAPL
    # RELIANCE.NS
    # TCS.NS
    # RELIANCE.BO
    # BTC-USD
    pattern = r"^[A-Z0-9\-]+(\.[A-Z]{2})?$"

    if not re.match(pattern, symbol):
        raise ValueError(f"Invalid stock symbol format: {symbol}")

    return True



def validate_portfolio_symbols(symbols: List[str]):

    if not symbols:
        raise ValueError("Portfolio cannot be empty")

    for symbol in symbols:
        validate_stock_symbol(symbol)

    return True


def validate_positive_number(value, field_name="value"):

    if value is None:
        raise ValueError(f"{field_name} cannot be None")

    if value < 0:
        raise ValueError(f"{field_name} must be positive")

    return True


def validate_confidence_level(confidence: float):

    if confidence <= 0 or confidence >= 1:
        raise ValueError(
            "Confidence level must be between 0 and 1"
        )

    return True
