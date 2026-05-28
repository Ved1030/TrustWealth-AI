from database.db import db
from database import queries


class PortfolioUploadRepository:

    def get_or_create_portfolio(self, user_id: int) -> dict:
        portfolio = db.fetch_one(queries.GET_PORTFOLIO_BY_USER, (user_id,))
        if portfolio:
            return dict(portfolio)
        db.execute(queries.INSERT_PORTFOLIO, (user_id, 0.0))
        created = db.fetch_one(queries.GET_PORTFOLIO_BY_USER, (user_id,))
        return dict(created) if created else None

    def delete_portfolio(self, user_id: int) -> None:
        portfolio = self.get_or_create_portfolio(user_id)
        if portfolio:
            db.execute(queries.DELETE_ALL_HOLDINGS, (portfolio["id"],))
            db.execute(queries.DELETE_ANALYSIS, (user_id,))
            db.execute(queries.DELETE_PORTFOLIO, (user_id,))

    def insert_holdings_batch(self, portfolio_id: int, holdings: list) -> None:
        for h in holdings:
            db.execute(queries.INSERT_HOLDING, (
                portfolio_id,
                h["symbol"],
                h["quantity"],
                h["avg_price"],
                h.get("sector", ""),
                h.get("notes", ""),
            ))

    def get_holdings(self, portfolio_id: int) -> list:
        rows = db.fetch_all(queries.GET_HOLDINGS, (portfolio_id,))
        return [dict(r) for r in rows]

    def get_holding_by_id(self, holding_id: int):
        row = db.fetch_one(queries.GET_HOLDING_BY_ID, (holding_id,))
        return dict(row) if row else None

    def update_holding(self, holding_id: int, symbol: str, quantity: float, avg_price: float, sector: str, notes: str) -> None:
        db.execute(queries.UPDATE_HOLDING, (symbol, quantity, avg_price, sector, notes, holding_id))

    def delete_holding(self, holding_id: int) -> None:
        db.execute(queries.DELETE_HOLDING, (holding_id,))

    def save_uploaded_file(self, user_id: int, filename: str, file_type: str, file_size: int, holdings_count: int) -> None:
        db.execute(queries.INSERT_UPLOADED_FILE, (user_id, filename, file_type, file_size, "completed", holdings_count))

    def get_uploaded_files(self, user_id: int) -> list:
        rows = db.fetch_all(queries.GET_UPLOADED_FILES, (user_id,))
        return [dict(r) for r in rows]

    def save_analysis(self, user_id: int, portfolio_id: int, analysis: dict) -> None:
        db.execute(queries.INSERT_PORTFOLIO_ANALYSIS, (
            user_id,
            portfolio_id,
            analysis.get("risk_score", 0),
            analysis.get("trust_score", 0),
            analysis.get("health_score", 0),
            analysis.get("crash_probability", 0),
            analysis.get("diversification_score", 0),
            analysis.get("total_value", 0),
            analysis.get("total_invested", 0),
            analysis.get("total_pnl", 0),
            analysis.get("top_holding", ""),
            str(analysis.get("sector_exposure", {})),
            str(analysis.get("strengths", [])),
            str(analysis.get("weaknesses", [])),
            str(analysis.get("recommendations", [])),
            analysis.get("ai_confidence", 0),
            analysis.get("status", "completed"),
        ))

    def get_latest_analysis(self, user_id: int):
        row = db.fetch_one(queries.GET_LATEST_ANALYSIS, (user_id,))
        if not row:
            return None
        result = dict(row)
        import json
        for key in ("sector_exposure", "strengths", "weaknesses", "recommendations"):
            if isinstance(result.get(key), str):
                try:
                    result[key] = json.loads(result[key])
                except (json.JSONDecodeError, TypeError):
                    pass
        return result

    def update_user_profile(self, user_id: int, name: str, risk_tolerance: str, investment_goal: str) -> None:
        db.execute(queries.UPDATE_USER_PROFILE, (name, risk_tolerance, investment_goal, user_id))
