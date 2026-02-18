import numpy as np
import pandas as pd


def validate_dataframe(df):

    if df is None or df.empty:
        raise ValueError("DataFrame is empty")

    return True


def normalize_series(series):

    return (series - series.mean()) / series.std()


def calculate_returns(prices):

    return prices.pct_change().dropna()
