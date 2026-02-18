"""
Backtesting Engine
==================

Purpose:
Test AI recommendation performance on historical data.

Uses:
- RecommendationEngine
- Historical price data

Outputs:
Total return
Annual return
Win rate
Performance vs market

USP:
AI performance validation
"""

from typing import Dict

import pandas as pd
import numpy as np

from utils.logger import LoggerManager

from ai_engine.recommendation_engine import RecommendationEngine


class BacktestingEngine:
    """
    Backtesting Engine
    """

    def __init__(self):

        self.logger = LoggerManager.get_logger(
            self.__class__.__name__
        )

        self.recommendation_engine = RecommendationEngine()

    # --------------------------------------------------
    # Main backtest function
    # --------------------------------------------------

    def run_backtest(
        self,
        symbol: str,
        price_data: pd.DataFrame,
        initial_capital: float = 100000
    ) -> Dict:

        try:

            self.logger.info(
                f"Running backtest for {symbol}"
            )

            prices = self._get_close_prices(price_data)

            returns = prices.pct_change().dropna()

            capital = initial_capital

            position = 0  # 0 = no position, 1 = invested

            trades = []

            portfolio_values = []

            for i in range(30, len(price_data)):

                historical_data = price_data.iloc[:i]

                recommendation = (
                    self.recommendation_engine
                    .generate_recommendation(
                        symbol,
                        historical_data
                    )["recommendation"]
                )

                current_return = returns.iloc[i - 1]

                # Trading logic

                if recommendation == "BUY" and position == 0:

                    position = 1

                    trades.append("BUY")

                elif recommendation == "SELL" and position == 1:

                    position = 0

                    trades.append("SELL")

                # Update capital

                if position == 1:

                    capital *= (1 + current_return)

                portfolio_values.append(capital)

            # Performance metrics

            total_return = (
                (capital - initial_capital)
                / initial_capital
            ) * 100

            market_return = (
                (prices.iloc[-1] - prices.iloc[0])
                / prices.iloc[0]
            ) * 100

            win_rate = self._calculate_win_rate(
                portfolio_values
            )

            result = {

                "symbol": symbol,

                "initial_capital":
                    float(initial_capital),

                "final_capital":
                    float(round(capital, 2)),

                "total_return_percent":
                    float(round(total_return, 2)),

                "market_return_percent":
                    float(round(market_return, 2)),

                "outperformance":
                    float(
                        round(
                            total_return - market_return,
                            2
                        )
                    ),

                "win_rate":
                    float(round(win_rate, 2)),

                "total_trades":
                    len(trades)

            }

            self.logger.info(
                f"Backtest completed for {symbol}"
            )

            return result

        except Exception as e:

            self.logger.error(
                f"Backtest failed: {str(e)}"
            )

            raise

    # --------------------------------------------------
    # Detect close column
    # --------------------------------------------------

    def _get_close_prices(
        self,
        df: pd.DataFrame
    ) -> pd.Series:

        possible_columns = [
            "Close",
            "close",
            "Adj Close",
            "adj_close",
            "adjclose"
        ]

        for col in possible_columns:

            if col in df.columns:
                return df[col]

        raise ValueError(
            f"No Close column found: {df.columns.tolist()}"
        )

    # --------------------------------------------------
    # Win rate calculation
    # --------------------------------------------------

    def _calculate_win_rate(
        self,
        portfolio_values
    ) -> float:

        wins = 0

        total = len(portfolio_values)

        for i in range(1, total):

            if portfolio_values[i] > portfolio_values[i - 1]:
                wins += 1

        if total == 0:
            return 0

        return (wins / total) * 100
