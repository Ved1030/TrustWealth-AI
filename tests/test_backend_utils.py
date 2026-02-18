import sys
import os

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from backend.utils.response_formatter import success_response
from backend.utils.validation import validate_stock_symbol
from backend.utils.security import generate_api_key


print(success_response("Test successful"))

validate_stock_symbol("AAPL")

print("Stock symbol valid")

print("Generated API key:", generate_api_key())
