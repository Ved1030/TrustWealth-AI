# database/schema.py

from database.db import db


CREATE_USERS_TABLE = """
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    risk_tolerance TEXT,
    investment_goal TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
"""


CREATE_PORTFOLIO_TABLE = """
CREATE TABLE IF NOT EXISTS portfolios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    total_value REAL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
);
"""


CREATE_HOLDINGS_TABLE = """
CREATE TABLE IF NOT EXISTS portfolio_holdings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    portfolio_id INTEGER,
    symbol TEXT,
    quantity REAL,
    avg_price REAL,
    FOREIGN KEY(portfolio_id) REFERENCES portfolios(id)
);
"""


CREATE_RECOMMENDATIONS_TABLE = """
CREATE TABLE IF NOT EXISTS ai_recommendations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    symbol TEXT,
    recommendation TEXT,
    confidence REAL,
    trust_score REAL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
"""


CREATE_LOGS_TABLE = """
CREATE TABLE IF NOT EXISTS system_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    level TEXT,
    message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
"""


def create_all_tables():
    db.execute(CREATE_USERS_TABLE)
    db.execute(CREATE_PORTFOLIO_TABLE)
    db.execute(CREATE_HOLDINGS_TABLE)
    db.execute(CREATE_RECOMMENDATIONS_TABLE)
    db.execute(CREATE_LOGS_TABLE)


if __name__ == "__main__":
    create_all_tables()
    print("All tables created successfully.")
