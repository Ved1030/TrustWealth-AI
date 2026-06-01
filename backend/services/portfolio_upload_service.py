import csv
import io
import math
import re
import json
from typing import Dict, List, Tuple
from utils.logger import LoggerManager

from backend.services.supabase_service import supabase_service

logger = LoggerManager.get_logger("PortfolioUploadService")

SYMBOL_HEADERS = {"symbol", "ticker", "stock_symbol", "stock", "security", "code", "scrip", "instrument", "isin"}
QTY_HEADERS = {"quantity", "qty", "shares", "share", "qnty", "count", "holding", "units", "nos"}
PRICE_HEADERS = {"avg_price", "avgprice", "average_price", "buy_price", "purchase_price", "cost", "price", "avg",
                 "average", "purchaseprice", "buyprice", "costprice", "buy", "purchase", "unitcost"}
SECTOR_HEADERS = {"sector", "industry", "segment", "category", "group"}
NOTES_HEADERS = {"notes", "note", "remarks", "comment", "comments"}


def _clean_header(raw: str) -> str:
    return raw.replace("\ufeff", "").replace("'", "").replace('"', "").strip().lower()


def _match_header(cleaned: str, candidates: set) -> bool:
    bare = re.sub(r"[\s_-]", "", cleaned)
    return cleaned in candidates or bare in {re.sub(r"[\s_-]", "", c) for c in candidates}


def _normalize_number(val: str) -> Tuple[float | None, str]:
    cleaned = re.sub(r"['\"$€£₹,\s]", "", val).strip()
    if not cleaned:
        return None, "empty value"
    try:
        parsed = float(cleaned)
        if not parsed or not math.isfinite(parsed):
            return None, f"invalid number '{cleaned}'"
        return parsed, ""
    except (ValueError, TypeError):
        return None, f"invalid number '{cleaned}'"


def _normalize_symbol(val: str) -> str:
    return re.sub(r"['\"`\s,;:.!@#$%^&*()+=]", "", val).strip().upper()


class PortfolioUploadService:

    def __init__(self):
        pass

    def parse_csv(self, content: str) -> Tuple[List[Dict], List[str]]:
        logger.debug("[CSVParser] Starting parse_csv")
        errors: List[str] = []

        if not content or not content.strip():
            logger.debug("[CSVParser] Empty content")
            return [], ["File is empty"]

        raw = content.lstrip("\ufeff")
        reader = csv.DictReader(io.StringIO(raw))

        if not reader.fieldnames:
            logger.debug("[CSVParser] No headers detected")
            return [], ["File has no headers"]

        raw_headers = reader.fieldnames
        logger.debug(f"[CSVParser] Detected Headers: {raw_headers}")

        cleaned_headers = [_clean_header(h) for h in raw_headers]
        mapped = {}
        for ch, rh in zip(cleaned_headers, raw_headers):
            if _match_header(ch, SYMBOL_HEADERS):
                mapped["symbol"] = rh
            elif _match_header(ch, QTY_HEADERS):
                mapped["quantity"] = rh
            elif _match_header(ch, PRICE_HEADERS):
                mapped["avg_price"] = rh
            elif _match_header(ch, SECTOR_HEADERS):
                mapped["sector"] = rh
            elif _match_header(ch, NOTES_HEADERS):
                mapped["notes"] = rh

        logger.debug(f"[CSVParser] Mapped Headers: {mapped}")

        symbol_col = mapped.get("symbol")
        qty_col = mapped.get("quantity")
        price_col = mapped.get("avg_price")
        sector_col = mapped.get("sector")
        notes_col = mapped.get("notes")

        if not symbol_col or not qty_col or not price_col:
            logger.debug("[CSVParser] Header mapping failed, attempting fallback...")
            numeric_cols = []
            text_cols = []
            for row in reader:
                for h in raw_headers:
                    val = row.get(h, "").strip()
                    num, _ = _normalize_number(val)
                    idx = raw_headers.index(h)
                    if num is not None:
                        if idx not in numeric_cols:
                            numeric_cols.append(idx)
                    elif val and idx not in text_cols:
                        text_cols.append(idx)
                break

            logger.debug(f"[CSVParser] Fallback \u2014 text cols: {text_cols}, numeric cols: {numeric_cols}")
            if text_cols:
                symbol_col = raw_headers[text_cols[0]]
            if len(numeric_cols) >= 1:
                qty_col = raw_headers[numeric_cols[0]]
            if len(numeric_cols) >= 2:
                price_col = raw_headers[numeric_cols[1]]

            if not symbol_col or not qty_col or not price_col:
                logger.debug("[CSVParser] Fallback also failed")
                return [], [
                    "Could not detect required columns. Ensure CSV has symbol, quantity, and avg_price columns.",
                    f"Detected headers: {', '.join(raw_headers)}",
                ]

            reader = csv.DictReader(io.StringIO(raw))

        holdings = []
        seen_symbols = set()
        row_num = 1

        for row in reader:
            row_num += 1
            raw_sym = (row.get(symbol_col) or "").strip().lstrip("\ufeff")
            raw_qty = (row.get(qty_col) or "").strip().lstrip("\ufeff")
            raw_prc = (row.get(price_col) or "").strip().lstrip("\ufeff")
            raw_sec = (row.get(sector_col) or "").strip() if sector_col else ""
            raw_nte = (row.get(notes_col) or "").strip() if notes_col else ""

            symbol = _normalize_symbol(raw_sym)

            if not symbol:
                errors.append(f"Row {row_num}: Missing stock symbol")
                continue
            if len(symbol) > 20:
                errors.append(f"Row {row_num}: Invalid stock symbol '{symbol}'")
                continue
            if not symbol.replace(" ", "").isalnum():
                errors.append(f"Row {row_num}: Symbol '{symbol}' contains invalid characters")
                continue

            qty, qty_err = _normalize_number(raw_qty)
            if qty is None:
                errors.append(f"Row {row_num}: {qty_err} for quantity in '{raw_qty}'")
                continue
            if qty <= 0:
                errors.append(f"Row {row_num}: Quantity must be greater than 0 for '{symbol}'")
                continue

            price, price_err = _normalize_number(raw_prc)
            if price is None:
                errors.append(f"Row {row_num}: {price_err} for avg_price in '{raw_prc}'")
                continue
            if price <= 0:
                errors.append(f"Row {row_num}: Avg price must be greater than 0 for '{symbol}'")
                continue

            sym_upper = symbol.upper()
            if sym_upper in seen_symbols:
                errors.append(f"Row {row_num}: Duplicate symbol '{symbol}'")
                continue
            seen_symbols.add(sym_upper)

            sector = raw_sec.strip().strip("'\"") or "Other"
            notes = raw_nte.strip().strip("'\"") or ""

            holdings.append({
                "symbol": symbol,
                "quantity": qty,
                "avg_price": price,
                "sector": sector,
                "notes": notes,
            })

        logger.debug(f"[CSVParser] Valid holdings: {len(holdings)}")
        logger.debug(f"[CSVParser] Rejected rows: {len(errors)}")
        for e in errors:
            logger.debug(f"[CSVParser]   {e}")

        return holdings, errors

    def validate_holdings(self, holdings: List[Dict]) -> List[str]:
        errors = []
        seen = set()
        for i, h in enumerate(holdings):
            if not h["symbol"] or not h["symbol"].isalnum():
                errors.append(f"Row {i + 1}: Invalid symbol '{h['symbol']}'")
            if h["quantity"] <= 0:
                errors.append(f"Row {i + 1}: Quantity must be positive for {h['symbol']}")
            if h["avg_price"] <= 0:
                errors.append(f"Row {i + 1}: Avg price must be positive for {h['symbol']}")
            symbol_upper = h["symbol"].upper()
            if symbol_upper in seen:
                errors.append(f"Row {i + 1}: Duplicate symbol '{h['symbol']}'")
            seen.add(symbol_upper)
        return errors

    def _create_portfolio_in_supabase(self, user_id: str) -> dict:
        if not supabase_service.is_available:
            raise RuntimeError("Supabase not available")
        portfolio = supabase_service.get_latest_user_portfolio(user_id)
        if portfolio:
            return portfolio
        portfolio = supabase_service.get_or_create_portfolio(user_id)
        return portfolio

    def process_upload(self, user_id: str, filename: str, content: str, file_type: str, file_size: int) -> Dict:
        print("[UPLOAD] user:", user_id)

        if file_type == "csv":
            holdings, parse_errors = self.parse_csv(content)
        else:
            raise ValueError(f"Unsupported file type: {file_type}")

        if not holdings:
            detail = "; ".join(parse_errors[:5]) if parse_errors else "Could not detect required columns."
            return {"success": False, "errors": parse_errors if parse_errors else [detail]}

        validation_errors = self.validate_holdings(holdings)
        all_errors = parse_errors + validation_errors

        portfolio = self._create_portfolio_in_supabase(user_id)
        portfolio_id = portfolio["id"]
        print("[UPLOAD] portfolio:", portfolio_id)

        # CSV upload replaces ALL holdings (full portfolio reset)
        supabase_service.delete_all_holdings(portfolio_id)
        supabase_service.add_holdings_batch(user_id, portfolio_id, holdings)
        supabase_service.update_portfolio_totals(portfolio_id)

        # Fetch ALL holdings from database (not just inserted rows)
        all_holdings = supabase_service.get_holdings(portfolio_id)
        symbols = [h.get("symbol") for h in all_holdings]
        print("[UPLOAD] total holdings after upload:", len(all_holdings), symbols)

        response = {
            "success": True,
            "portfolio_id": portfolio_id,
            "holdings": all_holdings,
            "count": len(all_holdings),
        }
        if all_errors:
            response["warnings"] = all_errors
            logger.debug(f"[Upload] Succeeded with {len(all_errors)} warning(s): {'; '.join(all_errors)}")

        return response

    def process_manual_holdings(self, user_id: str, holdings: List[Dict]) -> Dict:
        print("[MANUAL] user:", user_id)
        for h in holdings:
            print("[MANUAL]   input symbol:", h.get("symbol"), "qty:", h.get("quantity"))

        errors = self.validate_holdings(holdings)
        if errors:
            return {"success": False, "errors": errors}

        portfolio = self._create_portfolio_in_supabase(user_id)
        portfolio_id = portfolio["id"]
        print("[MANUAL] portfolio:", portfolio_id)

        # Manual holdings APPEND to existing (do NOT delete current holdings)
        supabase_service.add_holdings_batch(user_id, portfolio_id, holdings)
        supabase_service.update_portfolio_totals(portfolio_id)

        # Fetch ALL holdings from database (not just inserted rows)
        all_holdings = supabase_service.get_holdings(portfolio_id)
        symbols = [h.get("symbol") for h in all_holdings]
        print("[MANUAL] total holdings after append:", len(all_holdings), symbols)

        return {
            "success": True,
            "portfolio_id": portfolio_id,
            "holdings": all_holdings,
            "count": len(all_holdings),
        }

    def get_user_portfolio(self, user_id: str) -> Dict:
        portfolio = supabase_service.get_latest_user_portfolio(user_id)
        if not portfolio:
            return {"portfolio": None, "holdings": [], "risk_report": None, "trust_report": None}
        holdings = supabase_service.get_holdings(portfolio["id"])
        risk_report = supabase_service.get_risk_report(portfolio["id"])
        trust_report = supabase_service.get_trust_report(portfolio["id"])
        return {
            "portfolio": portfolio,
            "holdings": holdings,
            "risk_report": risk_report,
            "trust_report": trust_report,
        }

    def update_holding(self, holding_id: str, data: Dict) -> Dict:
        result = supabase_service.update_holding(holding_id, data)
        if not result:
            raise ValueError("Holding not found")
        return result

    def delete_holding(self, holding_id: str) -> None:
        supabase_service.delete_holding(holding_id)

    def analyze_portfolio(self, user_id: str) -> Dict:
        from backend.services.portfolio_analytics_service import PortfolioAnalyticsService

        portfolio = supabase_service.get_latest_user_portfolio(user_id)
        if not portfolio:
            raise ValueError("No portfolio found")
        portfolio_id = portfolio["id"]

        holdings = supabase_service.get_holdings(portfolio_id)
        if not holdings:
            raise ValueError("No holdings to analyze")

        print("PORTFOLIO:", portfolio_id)
        print("HOLDINGS:", len(holdings))

        analytics = PortfolioAnalyticsService()
        return analytics.analyze_portfolio(user_id, holdings)
