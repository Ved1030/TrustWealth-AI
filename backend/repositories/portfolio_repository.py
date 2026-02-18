# backend/repositories/portfolio_repository.py

from database.db import db
from database import queries


class PortfolioRepository:
    """
    Handles portfolio operations
    """

    def create_portfolio(
        self,
        user_id: int,
        total_value: float
    ) -> None:
        """
        Create portfolio for user
        """

        db.execute(
            queries.INSERT_PORTFOLIO,
            (user_id, total_value)
        )

    def get_portfolio_by_user(
        self,
        user_id: int
    ) -> dict | None:
        """
        Fetch portfolio by user ID
        """

        result = db.fetch_one(
            queries.GET_PORTFOLIO_BY_USER,
            (user_id,)
        )

        return dict(result) if result else None

    def add_holding(
        self,
        portfolio_id: int,
        symbol: str,
        quantity: float,
        avg_price: float
    ) -> None:
        """
        Add stock holding
        """

        db.execute(
            queries.INSERT_HOLDING,
            (portfolio_id, symbol, quantity, avg_price)
        )

    def get_holdings(
        self,
        portfolio_id: int
    ) -> list:
        """
        Fetch all holdings
        """

        result = db.fetch_all(
            queries.GET_HOLDINGS,
            (portfolio_id,)
        )

        return [dict(row) for row in result]
