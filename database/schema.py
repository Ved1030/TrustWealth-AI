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
    sector TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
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


CREATE_UPLOADED_FILES_TABLE = """
CREATE TABLE IF NOT EXISTS uploaded_files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    filename TEXT,
    file_type TEXT,
    file_size INTEGER,
    status TEXT DEFAULT 'pending',
    holdings_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
);
"""

CREATE_PORTFOLIO_ANALYSIS_TABLE = """
CREATE TABLE IF NOT EXISTS portfolio_analysis (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    portfolio_id INTEGER,
    risk_score REAL DEFAULT 0,
    trust_score REAL DEFAULT 0,
    health_score REAL DEFAULT 0,
    crash_probability REAL DEFAULT 0,
    diversification_score REAL DEFAULT 0,
    total_value REAL DEFAULT 0,
    total_invested REAL DEFAULT 0,
    total_pnl REAL DEFAULT 0,
    top_holding TEXT DEFAULT '',
    sector_exposure TEXT DEFAULT '{}',
    strengths TEXT DEFAULT '[]',
    weaknesses TEXT DEFAULT '[]',
    recommendations TEXT DEFAULT '[]',
    ai_confidence REAL DEFAULT 0,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(portfolio_id) REFERENCES portfolios(id)
);
"""


def create_all_tables():
    db.execute(CREATE_USERS_TABLE)
    db.execute(CREATE_PORTFOLIO_TABLE)
    db.execute(CREATE_HOLDINGS_TABLE)
    db.execute(CREATE_RECOMMENDATIONS_TABLE)
    db.execute(CREATE_LOGS_TABLE)
    db.execute(CREATE_UPLOADED_FILES_TABLE)
    db.execute(CREATE_PORTFOLIO_ANALYSIS_TABLE)


if __name__ == "__main__":
    create_all_tables()
    print("All tables created successfully.")
