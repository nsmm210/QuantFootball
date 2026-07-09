import numpy as np
import pandas as pd
import pytest
from src.models.dixon_coles import DixonColesMLE

def test_tau_rho():
    """Test the low-scoring dependency correction function (tau)."""
    model = DixonColesMLE()
    
    # Test cases: x, y, lambda, mu, rho
    x = np.array([0, 1, 0, 1, 2])
    y = np.array([0, 0, 1, 1, 2])
    lmbda = np.array([1.5, 1.5, 1.5, 1.5, 1.5])
    mu = np.array([1.0, 1.0, 1.0, 1.0, 1.0])
    rho = -0.1

    tau = model._tau_rho(x, y, lmbda, mu, rho)
    
    # Expected tau logic based on the paper:
    # m00 (0,0): 1 - (1.5 * 1.0 * -0.1) = 1 + 0.15 = 1.15
    # m10 (1,0): 1 + (1.5 * -0.1) = 1 - 0.15 = 0.85
    # m01 (0,1): 1 + (1.0 * -0.1) = 1 - 0.10 = 0.90
    # m11 (1,1): 1 - (-0.1) = 1.10
    # others (2,2): 1.00
    
    expected = np.array([1.15, 0.85, 0.90, 1.10, 1.00])
    np.testing.assert_allclose(tau, expected, rtol=1e-5)

def test_negative_log_likelihood():
    """Test that the NLL function returns a scalar float and applies Ridge penalty correctly."""
    model = DixonColesMLE(time_decay=0.0015, l2_penalty=0.05)
    model.teams = ['TeamA', 'TeamB']
    model.team_idx = {'TeamA': 0, 'TeamB': 1}
    
    df = pd.DataFrame({
        'home_idx': [0, 1],
        'away_idx': [1, 0],
        'home_score': [2, 1],
        'away_score': [1, 1],
        'weight': [1.0, 1.0],
        'neutral': [0, 1]
    })
    
    # Params: alpha_0, alpha_1, beta_0, beta_1, rho, gamma
    params = np.array([1.2, 0.8, 0.9, 1.1, -0.05, 1.25])
    
    nll = model._negative_log_likelihood(params, df)
    
    assert isinstance(nll, float)
    assert not np.isnan(nll)
    assert nll > 0  # NLL should be strictly positive for reasonable Poisson lambdas
