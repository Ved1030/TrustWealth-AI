# backend/services/portfolio_service.py

from backend.repositories.portfolio_repository import PortfolioRepository


class PortfolioService:

    def __init__(self):
        self.repo = PortfolioRepository()

    def create_portfolio(self, user_id, total_value):

        self.repo.create_portfolio(
            user_id,
            total_value
        )

    def get_portfolio(self, user_id):

        return self.repo.get_portfolio_by_user(user_id)

    def add_stock(
        self,
        portfolio_id,
        symbol,
        quantity,
        avg_price
    ):

        self.repo.add_holding(
            portfolio_id,
            symbol,
            quantity,
            avg_price
        )

    def get_holdings(self, portfolio_id):

        return self.repo.get_holdings(portfolio_id)
