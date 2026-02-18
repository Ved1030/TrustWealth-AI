from backend.repositories.user_repository import UserRepository
from backend.repositories.portfolio_repository import PortfolioRepository
from backend.repositories.logs_repository import LogsRepository

user_repo = UserRepository()
portfolio_repo = PortfolioRepository()
logs_repo = LogsRepository()


# Create user
user_repo.create_user(
    "Ved Mehta",
    "ved@test.com",
    "moderate",
    "buy car"
)

user = user_repo.get_user_by_email("ved@test.com")

print("User:", user)


# Create portfolio
portfolio_repo.create_portfolio(
    user_id=user["id"],
    total_value=100000
)

portfolio = portfolio_repo.get_portfolio_by_user(user["id"])

print("Portfolio:", portfolio)


# Add holding
portfolio_repo.add_holding(
    portfolio["id"],
    "RELIANCE.NS",
    10,
    2500
)

holdings = portfolio_repo.get_holdings(portfolio["id"])

print("Holdings:", holdings)


# Log test
logs_repo.log("INFO", "TrustWealth AI started")

logs = logs_repo.get_logs()

print("Logs:", logs)
