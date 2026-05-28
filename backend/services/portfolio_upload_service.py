import csv
import io
import json
from typing import Dict, List
from utils.logger import LoggerManager

from backend.repositories.portfolio_upload_repository import PortfolioUploadRepository

logger = LoggerManager.get_logger("PortfolioUploadService")


class PortfolioUploadService:

    def __init__(self):
        self.repo = PortfolioUploadRepository()

    def parse_csv(self, content: str) -> List[Dict]:
        reader = csv.DictReader(io.StringIO(content))
        holdings = []
        for row in reader:
            symbol = row.get("symbol", "").strip().upper()
            try:
                quantity = float(row.get("quantity", 0))
                avg_price = float(row.get("avg_price", 0))
            except (ValueError, TypeError):
                continue
            if not symbol or quantity <= 0 or avg_price <= 0:
                continue
            holdings.append({
                "symbol": symbol,
                "quantity": quantity,
                "avg_price": avg_price,
                "sector": row.get("sector", "").strip(),
                "notes": row.get("notes", "").strip(),
            })
        return holdings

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

    def process_upload(self, user_id: int, filename: str, content: str, file_type: str, file_size: int) -> Dict:
        if file_type == "csv":
            holdings = self.parse_csv(content)
        else:
            raise ValueError(f"Unsupported file type: {file_type}")

        errors = self.validate_holdings(holdings)
        if errors:
            return {"success": False, "errors": errors}

        portfolio = self.repo.get_or_create_portfolio(user_id)
        self.repo.delete_portfolio(user_id)
        portfolio = self.repo.get_or_create_portfolio(user_id)

        self.repo.insert_holdings_batch(portfolio["id"], holdings)
        self.repo.save_uploaded_file(user_id, filename, file_type, file_size, len(holdings))

        result = self.repo.get_holdings(portfolio["id"])

        return {
            "success": True,
            "portfolio_id": portfolio["id"],
            "holdings": result,
            "count": len(result),
        }

    def process_manual_holdings(self, user_id: int, holdings: List[Dict]) -> Dict:
        errors = self.validate_holdings(holdings)
        if errors:
            return {"success": False, "errors": errors}

        portfolio = self.repo.get_or_create_portfolio(user_id)
        self.repo.delete_portfolio(user_id)
        portfolio = self.repo.get_or_create_portfolio(user_id)

        self.repo.insert_holdings_batch(portfolio["id"], holdings)
        self.repo.save_uploaded_file(user_id, "manual_entry", "manual", 0, len(holdings))

        result = self.repo.get_holdings(portfolio["id"])

        return {
            "success": True,
            "portfolio_id": portfolio["id"],
            "holdings": result,
            "count": len(result),
        }

    def get_user_portfolio(self, user_id: int) -> Dict:
        portfolio = self.repo.get_or_create_portfolio(user_id)
        holdings = self.repo.get_holdings(portfolio["id"])
        uploaded = self.repo.get_uploaded_files(user_id)
        analysis = self.repo.get_latest_analysis(user_id)
        return {
            "portfolio": portfolio,
            "holdings": holdings,
            "uploaded_files": uploaded,
            "analysis": analysis,
        }

    def update_holding(self, holding_id: int, data: Dict) -> Dict:
        existing = self.repo.get_holding_by_id(holding_id)
        if not existing:
            raise ValueError("Holding not found")
        self.repo.update_holding(
            holding_id,
            data.get("symbol", existing["symbol"]),
            float(data.get("quantity", existing["quantity"])),
            float(data.get("avg_price", existing["avg_price"])),
            data.get("sector", existing.get("sector", "")),
            data.get("notes", existing.get("notes", "")),
        )
        return self.repo.get_holding_by_id(holding_id)

    def delete_holding(self, holding_id: int) -> None:
        self.repo.delete_holding(holding_id)

    def analyze_portfolio(self, user_id: int) -> Dict:
        from ai_engine.risk_engine import RiskEngine
        from ai_engine.trust_score import TrustScoreEngine
        from ai_engine.crash_predictor import CrashPredictor
        from ai_engine.health_score import HealthScoreEngine
        from ai_engine.portfolio_doctor import PortfolioDoctor
        from ai_engine.recommendation_engine import RecommendationEngine
        from data_layer.stock_fetcher import StockFetcher

        portfolio = self.repo.get_or_create_portfolio(user_id)
        holdings = self.repo.get_holdings(portfolio["id"])
        if not holdings:
            raise ValueError("No holdings to analyze")

        fetcher = StockFetcher()
        risk_engine = RiskEngine()
        trust_engine = TrustScoreEngine()
        crash_predictor = CrashPredictor()
        health_engine = HealthScoreEngine()
        portfolio_doctor = PortfolioDoctor()

        total_invested = sum(h["quantity"] * h["avg_price"] for h in holdings)
        total_value = 0
        sector_exposure = {}
        total_risk = 0
        total_health = 0
        total_trust = 0
        total_crash = 0
        strengths = []
        weaknesses = []
        recommendations = []
        scores = []

        for h in holdings:
            try:
                df = fetcher.fetch_stock_data(h["symbol"])
                if df is None or df.empty:
                    continue
                risk = risk_engine.analyze_risk(df) if hasattr(risk_engine, "analyze_risk") else {"risk_score": 30}
                crash = crash_predictor.predict(df) if hasattr(crash_predictor, "predict") else {"crash_probability": 20}
                health = health_engine.calculate_health_score(df) if hasattr(health_engine, "calculate_health_score") else {"health_score": 70}

                risk_score = risk.get("risk_score", 30)
                crash_prob = crash.get("crash_probability", 20)
                health_score = health.get("health_score", 70)

                current_price = float(df["close"].iloc[-1]) if "close" in df.columns else h["avg_price"]
                holding_value = h["quantity"] * current_price
                total_value += holding_value

                sector = h.get("sector", "Other")
                sector_exposure[sector] = sector_exposure.get(sector, 0) + holding_value

                total_risk += risk_score * holding_value
                total_health += health_score * holding_value
                total_crash += crash_prob * holding_value
                scores.append({
                    "symbol": h["symbol"],
                    "risk_score": risk_score,
                    "crash_probability": crash_prob,
                    "health_score": health_score,
                })

                if risk_score > 60:
                    weaknesses.append(f"{h['symbol']} has high risk ({risk_score}/100)")
                else:
                    strengths.append(f"{h['symbol']} has manageable risk ({risk_score}/100)")

            except Exception as e:
                logger.error(f"Analysis failed for {h['symbol']}: {str(e)}")
                current_price = h["avg_price"]
                holding_value = h["quantity"] * current_price
                total_value += holding_value
                sector = h.get("sector", "Other")
                sector_exposure[sector] = sector_exposure.get(sector, 0) + holding_value

        avg_risk = total_risk / total_value if total_value > 0 else 30
        avg_health = total_health / total_value if total_value > 0 else 70
        avg_crash = total_crash / total_value if total_value > 0 else 20

        num_symbols = len(holdings)
        sector_count = len(sector_exposure)
        diversification = min(100, (sector_count / max(1, num_symbols)) * 100 + min(num_symbols * 10, 50))

        total_pnl = total_value - total_invested
        top_holding = max(holdings, key=lambda h: h["quantity"] * h["avg_price"])["symbol"] if holdings else ""

        if avg_risk > 50:
            weaknesses.append("Portfolio has above-average risk exposure")
        if diversification < 40:
            weaknesses.append("Low diversification across sectors")
        if sector_count <= 2:
            weaknesses.append("Portfolio is concentrated in too few sectors")
        if total_pnl < 0:
            weaknesses.append("Portfolio is currently in loss position")
        if total_pnl > 0:
            strengths.append(f"Portfolio is profitable (+{total_pnl:.2f})")
        if diversification > 60:
            strengths.append("Good diversification across sectors")
        if avg_health > 60:
            strengths.append("Overall portfolio health is strong")

        ai_confidence = min(100, 70 + min(num_symbols * 3, 20) + (10 if total_value > 0 else 0))

        analysis = {
            "risk_score": round(avg_risk, 1),
            "trust_score": round(100 - avg_risk * 0.5 + diversification * 0.3, 1),
            "health_score": round(avg_health, 1),
            "crash_probability": round(avg_crash, 1),
            "diversification_score": round(diversification, 1),
            "total_value": round(total_value, 2),
            "total_invested": round(total_invested, 2),
            "total_pnl": round(total_pnl, 2),
            "top_holding": top_holding,
            "sector_exposure": {k: round(v, 2) for k, v in sorted(sector_exposure.items(), key=lambda x: -x[1])},
            "strengths": strengths,
            "weaknesses": weaknesses,
            "recommendations": [
                "Consider adding more sectors to improve diversification" if diversification < 50 else "Diversification looks healthy",
                "Review high-risk holdings for potential rebalancing" if avg_risk > 50 else "Risk levels are within acceptable range",
                "Set stop-loss orders for volatile positions" if avg_crash > 30 else "Crash risk is manageable",
            ],
            "ai_confidence": round(ai_confidence, 1),
            "status": "completed",
            "holdings_analyzed": len(holdings),
            "scores": scores,
        }

        self.repo.save_analysis(user_id, portfolio["id"], analysis)
        return analysis
