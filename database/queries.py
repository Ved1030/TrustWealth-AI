# database/queries.py

# USER QUERIES

INSERT_USER = """
INSERT INTO users (name, email, risk_tolerance, investment_goal)
VALUES (?, ?, ?, ?);
"""

GET_USER_BY_EMAIL = """
SELECT * FROM users WHERE email = ?;
"""

GET_USER_BY_ID = """
SELECT * FROM users WHERE id = ?;
"""

UPDATE_USER_PROFILE = """
UPDATE users SET name = ?, risk_tolerance = ?, investment_goal = ? WHERE id = ?;
"""


# PORTFOLIO QUERIES

INSERT_PORTFOLIO = """
INSERT INTO portfolios (user_id, total_value)
VALUES (?, ?);
"""

GET_PORTFOLIO_BY_USER = """
SELECT * FROM portfolios WHERE user_id = ?;
"""

DELETE_PORTFOLIO = """
DELETE FROM portfolios WHERE user_id = ?;
"""


# HOLDINGS

INSERT_HOLDING = """
INSERT INTO portfolio_holdings (portfolio_id, symbol, quantity, avg_price, sector, notes)
VALUES (?, ?, ?, ?, ?, ?);
"""

INSERT_HOLDINGS_BATCH = """
INSERT INTO portfolio_holdings (portfolio_id, symbol, quantity, avg_price, sector, notes)
VALUES (?, ?, ?, ?, ?, ?);
"""

GET_HOLDINGS = """
SELECT * FROM portfolio_holdings WHERE portfolio_id = ?;
"""

GET_HOLDING_BY_ID = """
SELECT * FROM portfolio_holdings WHERE id = ?;
"""

UPDATE_HOLDING = """
UPDATE portfolio_holdings SET symbol = ?, quantity = ?, avg_price = ?, sector = ?, notes = ? WHERE id = ?;
"""

DELETE_HOLDING = """
DELETE FROM portfolio_holdings WHERE id = ?;
"""

DELETE_ALL_HOLDINGS = """
DELETE FROM portfolio_holdings WHERE portfolio_id = ?;
"""


# UPLOADED FILES

INSERT_UPLOADED_FILE = """
INSERT INTO uploaded_files (user_id, filename, file_type, file_size, status, holdings_count)
VALUES (?, ?, ?, ?, ?, ?);
"""

GET_UPLOADED_FILES = """
SELECT * FROM uploaded_files WHERE user_id = ? ORDER BY created_at DESC;
"""


# PORTFOLIO ANALYSIS

INSERT_PORTFOLIO_ANALYSIS = """
INSERT INTO portfolio_analysis (user_id, portfolio_id, risk_score, trust_score, health_score,
    crash_probability, diversification_score, total_value, total_invested, total_pnl,
    top_holding, sector_exposure, strengths, weaknesses, recommendations, ai_confidence, status)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
"""

GET_LATEST_ANALYSIS = """
SELECT * FROM portfolio_analysis WHERE user_id = ? ORDER BY created_at DESC LIMIT 1;
"""

DELETE_ANALYSIS = """
DELETE FROM portfolio_analysis WHERE user_id = ?;
"""


# RECOMMENDATIONS

INSERT_RECOMMENDATION = """
INSERT INTO ai_recommendations (symbol, recommendation, confidence, trust_score)
VALUES (?, ?, ?, ?);
"""


# LOGS

INSERT_LOG = """
INSERT INTO system_logs (level, message)
VALUES (?, ?);
"""

GET_LOGS = """
SELECT * FROM system_logs ORDER BY created_at DESC;
"""
