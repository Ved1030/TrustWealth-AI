import re
import logging
from typing import Optional, Tuple

logger = logging.getLogger("IntentClassifier")

INTENTS = [
    "stock_analysis", "buy_sell_recommendation", "portfolio_health",
    "diversification_check", "risk_assessment", "stress_testing",
    "compare_stocks", "market_outlook", "goal_planning",
    "retirement_projection", "sentiment_analysis", "greeting",
    "follow_up", "help_request", "unknown"
]

STOCK_ANALYSIS_PATTERNS = [
    r"\b(analyze|analysis|research|evaluate|check|review|look at)\s+(?:the\s+)?(?:stock\s+)?(\w+(?:\s+\w+)?)",
    r"\b(what do you think about|what about|thoughts on|opinion on|how is)\s+(\w+(?:\s+\w+)?)",
    r"\bhow\s+(?:is|are)\s+(\w+(?:\s+\w+)?)\s+(?:doing|performing|looking)",
    r"\b(tell me about|info on|details on|give me)\s+(\w+(?:\s+\w+)?)",
    r"\b(\w+(?:\.NS)?)\s+(?:price|analysis|overview|report|fundamentals)",
]

BUY_SELL_PATTERNS = [
    r"\b(should I buy|should I invest|good time to buy|good time to enter|buy now)\s+(?:in\s+)?(\w+(?:\s+\w+)?)",
    r"\b(should I sell|should I exit|time to sell|sell now)\s+(?:in\s+)?(\w+(?:\s+\w+)?)",
    r"\b(buy or sell|buy sell|recommend|recommendation)\s+(?:on\s+)?(\w+(?:\s+\w+)?)?",
    r"\b(is\s+)?(\w+(?:\s+\w+)?)\s+(?:a\s+)?(?:good\s+)?(?:buy|investment|pick)",
    r"\bwhat (?:should I|do you) (?:buy|invest in|recommend|suggest)",
    r"\bgood (?:time|opportunity|moment)\s+to\s+(?:buy|invest|enter)",
    r"\bshare (?:price|target|view)\s+(?:for\s+)?(\w+(?:\s+\w+)?)",
]

PORTFOLIO_HEALTH_PATTERNS = [
    r"\bportfolio\s*(?:health|check|analysis|review|summary|status|overview)",
    r"\bhow (?:is|am I|is my) (?:portfolio|investment)",
    r"\b(?:my\s+)?(?:holdings|portfolio)\s*(?:performance|return|pnl)",
    r"\bshow (?:me )?(?:my )?portfolio",
]

DIVERSIFICATION_PATTERNS = [
    r"\bdiversif",
    r"\bconcentrat",
    r"\bsector (?:exposure|allocation|weight|breakdown)",
    r"\bhow (?:diversified|balanced) (?:is|am)",
    r"\bover(?:ly| )?exposed",
]

RISK_PATTERNS = [
    r"\brisk\s*(?:profile|assessment|analysis|level|score|classification)?",
    r"\b(?:how\s+)?risky",
    r"\bvar\b",
    r"\bvalue at risk",
    r"\bdrawdown",
    r"\bvolatility",
    r"\bsharpe",
    r"\bdefensive",
    r"\bbeta\b",
    r"\bhow safe",
]

STRESS_PATTERNS = [
    r"\bstress\s*test",
    r"\bcrash\b",
    r"\bsimulat",
    r"\bwhat if (?:the )?market",
    r"\bworst (?:case|scenario)",
    r"\bsurvive",
]

COMPARE_PATTERNS = [
    r"\bcompare\b",
    r"\bvs\b",
    r"\bversus\b",
    r"\bwhich is better",
    r"\bwhich one (?:should|is)",
    r"\bdifference between",
]

MARKET_OUTLOOK_PATTERNS = [
    r"\bmarket (?:outlook|overview|update|trend|condition|environment)",
    r"\bhow (?:is|are) (?:the )?(?:market|nifty|sensex)",
    r"\bwhat (?:is|are) (?:the )?(?:market|indices|nifty|sensex)",
    r"\b(?:market|economic|macro)\s*(?:outlook|forecast)",
    r"\bweekly (?:market|outlook)",
]

GOAL_PATTERNS = [
    r"\bgoal\b",
    r"\bretire",
    r"\bplanning",
    r"\bfinancial (?:goal|freedom|independence|target)",
    r"\bwealth (?:goal|target|plan)",
    r"\bsave for",
    r"\bfuture (?:plan|value)",
]

SENTIMENT_PATTERNS = [
    r"\bsentiment",
    r"\bmood",
    r"\bbullish",
    r"\bbearish",
    r"\bmarket (?:mood|sentiment|feeling)",
    r"\binvestor (?:sentiment|confidence)",
]

GREETING_PATTERNS = [
    r"^(?:hi|hello|hey|good morning|good afternoon|good evening|namaste|yo)\b",
    r"\bhow (?:are you|you doing|is it going)\b",
    r"^(?:what'?s up|sup)\b",
]

HELP_PATTERNS = [
    r"\bhelp\b",
    r"\bwhat can you do",
    r"\bwhat (?:are|is) your (?:capabilities|features|options)",
    r"\bhow (?:do|can) I (?:use|start|begin)",
    r"\bcommands?\b",
    r"\boptions?\b",
]

FOLLOW_UP_PATTERNS = [
    r"^(?:and|but|so|then|also|what about)",
    r"^(?:how about|what about)",
    r"^(?:why|how|when|where) (?:is|are|does|did|would|will|can)",
    r"\bit\b",
    r"\bthis stock\b",
    r"\bthat company\b",
    r"\bthe same\b",
    r"^(?:tell me more|explain|elaborate|go on)",
]


def classify_intent(message: str, context: Optional[dict] = None) -> str:
    msg_lower = message.lower().strip()
    context = context or {}

    if not msg_lower:
        return "unknown"

    if re.match(GREETING_PATTERNS[0], msg_lower):
        return "greeting"

    if re.search(r"\bhelp\b", msg_lower) and not re.search(r"\b(?:portfolio|stock|risk|market)\b", msg_lower):
        return "help_request"
    for pattern in HELP_PATTERNS:
        if re.search(pattern, msg_lower):
            return "help_request"

    has_follow_up_marker = any(re.search(p, msg_lower) for p in FOLLOW_UP_PATTERNS)

    has_entity = _extract_ticker_from_text(message) is not None

    for pattern in BUY_SELL_PATTERNS:
        if re.search(pattern, msg_lower):
            return "buy_sell_recommendation"

    for pattern in DIVERSIFICATION_PATTERNS:
        if re.search(pattern, msg_lower):
            return "diversification_check"

    for pattern in STRESS_PATTERNS:
        if re.search(pattern, msg_lower):
            return "stress_testing"

    for pattern in RISK_PATTERNS:
        if re.search(pattern, msg_lower):
            all_text = msg_lower
            stock_keywords = ["price", "pe", "eps", "revenue", "profit"]
            if not any(k in all_text for k in stock_keywords):
                return "risk_assessment"

    for pattern in PORTFOLIO_HEALTH_PATTERNS:
        if re.search(pattern, msg_lower):
            return "portfolio_health"

    for pattern in COMPARE_PATTERNS:
        if re.search(pattern, msg_lower):
            symbols = _find_symbols_in_text(message, context)
            if len(symbols) >= 2:
                return "compare_stocks"
            return "compare_stocks"

    for pattern in MARKET_OUTLOOK_PATTERNS:
        if re.search(pattern, msg_lower):
            return "market_outlook"

    for pattern in SENTIMENT_PATTERNS:
        if re.search(pattern, msg_lower):
            return "sentiment_analysis"

    for pattern in GOAL_PATTERNS:
        if re.search(pattern, msg_lower):
            return "goal_planning"

    for pattern in STOCK_ANALYSIS_PATTERNS:
        if re.search(pattern, msg_lower):
            return "stock_analysis"

    if has_entity and not has_follow_up_marker:
        return "stock_analysis"

    if has_follow_up_marker:
        if context and context.get("last_intent"):
            return context["last_intent"]
        return "follow_up"

    if re.search(GREETING_PATTERNS[1], msg_lower):
        return "greeting"

    return "unknown"


SYMBOL_MAP = {
    "reliance": "RELIANCE.NS", "ril": "RELIANCE.NS", "reliance industries": "RELIANCE.NS",
    "tcs": "TCS.NS", "tata consultancy": "TCS.NS", "tata consultancy services": "TCS.NS",
    "infosys": "INFY.NS", "infy": "INFY.NS",
    "hdfc bank": "HDFCBANK.NS", "hdfcbank": "HDFCBANK.NS",
    "hdfc life": "HDFCLIFE.NS", "hd fclife": "HDFCLIFE.NS", "hdfclife": "HDFCLIFE.NS",
    "icici bank": "ICICIBANK.NS", "icicibank": "ICICIBANK.NS",
    "sbi": "SBIN.NS", "state bank": "SBIN.NS", "state bank of india": "SBIN.NS",
    "itc": "ITC.NS",
    "hindustan unilever": "HINDUNILVR.NS", "hul": "HINDUNILVR.NS", "hindunilvr": "HINDUNILVR.NS",
    "tata motors": "TATAMOTORS.NS", "tatamotors": "TATAMOTORS.NS",
    "maruti": "MARUTI.NS", "maruti suzuki": "MARUTI.NS",
    "sun pharma": "SUNPHARMA.NS", "sunpharma": "SUNPHARMA.NS",
    "bajaj finance": "BAJFINANCE.NS", "bajfinance": "BAJFINANCE.NS",
    "bharti airtel": "BHARTIARTL.NS", "airtel": "BHARTIARTL.NS", "bhartiartl": "BHARTIARTL.NS",
    "asian paints": "ASIANPAINT.NS", "asianpaint": "ASIANPAINT.NS",
    "tata steel": "TATASTEEL.NS", "tatasteel": "TATASTEEL.NS",
    "wipro": "WIPRO.NS",
    "tech mahindra": "TECHM.NS", "techm": "TECHM.NS",
    "power grid": "POWERGRID.NS", "powergrid": "POWERGRID.NS",
    "ntpc": "NTPC.NS",
    "kotak bank": "KOTAKBANK.NS", "kotakmahindra": "KOTAKBANK.NS", "kotakmahindra bank": "KOTAKBANK.NS",
    "axis bank": "AXISBANK.NS", "axisbank": "AXISBANK.NS",
    "nestle": "NESTLEIND.NS", "nestl\u00e9": "NESTLEIND.NS",
    "apple": "AAPL", "microsoft": "MSFT", "google": "GOOGL", "amazon": "AMZN",
    "meta": "META", "tesla": "TSLA", "nvidia": "NVDA",
}


def _extract_ticker_from_text(text: str) -> Optional[str]:
    text_lower = text.lower().strip()
    for name, sym in SYMBOL_MAP.items():
        if name in text_lower:
            return sym
    return None


def _find_symbols_in_text(text: str, context: Optional[dict] = None) -> list:
    text_lower = text.lower().strip()
    found = []
    for name, sym in SYMBOL_MAP.items():
        if name in text_lower:
            found.append(sym)
    return found


def extract_entities(message: str, context: Optional[dict] = None) -> dict:
    msg_lower = message.lower().strip()
    context = context or {}

    tickers = []
    company_names = []

    for name, sym in SYMBOL_MAP.items():
        if name in msg_lower:
            tickers.append(sym)
            company_names.append(name)

    tickers = list(dict.fromkeys(tickers))
    company_names = list(dict.fromkeys(company_names))

    sectors_found = []
    sector_keywords = {
        "technology": ["tech", "software", "it ", "information technology"],
        "banking": ["bank", "banking", "financial service"],
        "pharmaceutical": ["pharma", "drug", "healthcare"],
        "automotive": ["auto", "car", "vehicle"],
        "energy": ["energy", "oil", "gas", "power"],
        "fmcg": ["fmcg", "consumer goods", "food"],
        "telecom": ["telecom", "telecommunication"],
    }
    for sector, keywords in sector_keywords.items():
        if any(k in msg_lower for k in keywords):
            sectors_found.append(sector)

    return {
        "tickers": tickers,
        "company_names": company_names,
        "sectors": sectors_found,
        "has_single_ticker": len(tickers) == 1,
        "has_multiple_tickers": len(tickers) >= 2,
        "last_ticker_from_context": context.get("last_ticker"),
        "last_portfolio_from_context": context.get("last_portfolio"),
    }
