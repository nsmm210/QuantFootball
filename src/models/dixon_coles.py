import numpy as np
import pandas as pd
from scipy.optimize import minimize
from typing import Dict, Any

class DixonColesMLE:
    def __init__(self, time_decay: float = 0.0015, l2_penalty: float = 0.05):
        self.xi = time_decay
        self.eta = l2_penalty
        self.teams = []
        self.team_idx = {}

    def _tau_rho(self, x: np.ndarray, y: np.ndarray, lmbda: np.ndarray, mu: np.ndarray, rho: float) -> np.ndarray:
        """Dependence correction factor for low-scoring matches."""
        tau = np.ones_like(x, dtype=float)
        
        m00 = (x == 0) & (y == 0)
        m10 = (x == 1) & (y == 0)
        m01 = (x == 0) & (y == 1)
        m11 = (x == 1) & (y == 1)
        
        tau[m00] = 1 - lmbda[m00] * mu[m00] * rho
        tau[m10] = 1 + lmbda[m10] * rho
        tau[m01] = 1 + mu[m01] * rho
        tau[m11] = 1 - rho
        
        return np.clip(tau, 1e-10, None)

    def _negative_log_likelihood(self, params: np.ndarray, df: pd.DataFrame) -> float:
        n_teams = len(self.teams)
        alpha = params[:n_teams]
        beta = params[n_teams:2*n_teams]
        rho = params[-2]
        gamma = params[-1]
        
        h_idx, a_idx = df['home_idx'].values, df['away_idx'].values
        x, y = df['home_score'].values, df['away_score'].values
        weights = df['weight'].values
        is_neutral = df['neutral'].values
        
        # Apply home advantage conditionally based on venue neutrality
        gamma_vector = np.where(is_neutral, 1.0, gamma)
        
        lmbda = np.clip(alpha[h_idx] * beta[a_idx] * gamma_vector, 1e-10, None)
        mu = np.clip(alpha[a_idx] * beta[h_idx], 1e-10, None)
        
        tau = self._tau_rho(x, y, lmbda, mu, rho)
        
        # Log-Likelihood
        ll = np.log(tau) + (x * np.log(lmbda) - lmbda) + (y * np.log(mu) - mu)
        nll = -np.sum(weights * ll)
        
        # Ridge Regularization (L2) to prevent overfitting by pushing parameters towards the mean (1.0)
        l2_reg = self.eta * (np.sum((alpha - 1.0)**2) + np.sum((beta - 1.0)**2))
        return nll + l2_reg

    def fit(self, matches_df: pd.DataFrame, current_date: pd.Timestamp) -> Dict[str, Any]:
        self.teams = np.unique(matches_df[['home_team', 'away_team']].values)
        self.team_idx = {team: i for i, team in enumerate(self.teams)}
        n_teams = len(self.teams)
        
        df = matches_df.copy()
        df['home_idx'] = df['home_team'].map(self.team_idx)
        df['away_idx'] = df['away_team'].map(self.team_idx)
        
        # Time-decay weighting to penalize historical matches
        days_ago = (current_date - pd.to_datetime(df['date'])).dt.days
        df['weight'] = np.exp(-self.xi * days_ago)
        
        init_params = np.concatenate([np.ones(n_teams), np.ones(n_teams), [0.0], [1.1]])
        
        # Constraint: The average attack strength across the simulation universe must equal 1.0
        constraints = [{'type': 'eq', 'fun': lambda x: np.mean(x[:n_teams]) - 1.0}]
        bounds = [(0.1, 4.0)] * (2 * n_teams) + [(-0.2, 0.2), (0.8, 1.5)]
        
        opt_res = minimize(
            self._negative_log_likelihood, init_params, args=(df,), 
            method='SLSQP', bounds=bounds, constraints=constraints
        )
        
        return {
            'attack': {team: opt_res.x[i] for team, i in self.team_idx.items()},
            'defense': {team: opt_res.x[n_teams + i] for team, i in self.team_idx.items()},
            'rho': opt_res.x[-2],
            'gamma': opt_res.x[-1]
        }