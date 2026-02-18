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


# PORTFOLIO QUERIES

INSERT_PORTFOLIO = """
INSERT INTO portfolios (user_id, total_value)
VALUES (?, ?);
"""

GET_PORTFOLIO_BY_USER = """
SELECT * FROM portfolios WHERE user_id = ?;
"""


# HOLDINGS

INSERT_HOLDING = """
INSERT INTO portfolio_holdings (portfolio_id, symbol, quantity, avg_price)
VALUES (?, ?, ?, ?);
"""

GET_HOLDINGS = """
SELECT * FROM portfolio_holdings WHERE portfolio_id = ?;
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
