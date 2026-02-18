import numpy as np


def calculate_volatility(returns):

    return np.std(returns)


def calculate_mean_return(returns):

    return np.mean(returns)


def calculate_var(returns, confidence=0.95):

    return np.percentile(returns, (1 - confidence) * 100)


def calculate_cvar(returns, confidence=0.95):

    var = calculate_var(returns, confidence)

    return returns[returns <= var].mean()
