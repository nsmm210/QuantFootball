import numpy as np
import pandas as pd
import sqlite3
from scipy.stats import poisson
from dataclasses import dataclass, field
from typing import List, Tuple, Dict, Optional
from functools import lru_cache


@dataclass
class MatchProbabilities:
    home_win: float
    draw: float
    away_win: float
    expected_goals_home: float
    expected_goals_away: float


@dataclass
class ScorePrediction:
    home_goals: int
    away_goals: int
    probability: float

    def __str__(self):
        return f"{self.home_goals}-{self.away_goals} ({self.probability:.1%})"


@dataclass
class MatchAnalysis:
    """Comprehensive match analysis containing all metrics derived from the Dixon-Coles matrix."""
    # Baseline probabilities
    probabilities: MatchProbabilities
    # Over/Under betting markets
    over_under: Dict[str, float] = field(default_factory=dict)  # {"0.5": 0.82, "1.5": 0.65, ...}
    # Both Teams to Score
    btts: float = 0.0
    # Most probable exact scorelines
    most_likely_scores: List[ScorePrediction] = field(default_factory=list)
    # Marginal Probability Mass Functions (PMFs)
    score_distribution_home: np.ndarray = field(default_factory=lambda: np.array([]))
    score_distribution_away: np.ndarray = field(default_factory=lambda: np.array([]))
    # Complete joint probability matrix (for external consumption)
    joint_matrix: np.ndarray = field(default_factory=lambda: np.array([]))


@dataclass
class TeamProfile:
    """Quantitative profile of a national team."""
    name: str
    alpha_attack: float
    beta_defense: float
    expected_goals_scored: float   # Average xG generated against a neutral team (α=1, β=1)
    expected_goals_conceded: float  # Average xG conceded against a neutral team
    offensive_rating: float  # 0-100 normalized
    defensive_rating: float  # 0-100 normalized (inverted: lower β = higher defensive rating)
    # Enriched enterprise data
    fifa_rank: int = 999
    fifa_points: float = 0.0
    elo_rating: float = 1500.0
    elo_rank: Optional[int] = None
    xg_fbref: Optional[float] = None
    possession_pct: Optional[float] = None
    shots_per_90: Optional[float] = None
    save_pct: Optional[float] = None
    has_advanced_data: bool = False


class ProbabilisticInference:
    def __init__(self, db_path: str, max_goals: int = 12):
        self.db_path = db_path
        self.max_goals = max_goals
        self.grid = np.arange(self.max_goals)
        self._load_parameters()

    def _load_parameters(self):
        """Loads mathematical parameters and team profiles into memory (O(1) access)."""
        with sqlite3.connect(self.db_path) as conn:
            df_params = pd.read_sql_query("SELECT * FROM model_team_parameters", conn)
            df_globals = pd.read_sql_query("SELECT * FROM model_global_parameters", conn)

            self.attack = dict(zip(df_params['team_name'], df_params['alpha_attack']))
            self.defense = dict(zip(df_params['team_name'], df_params['beta_defense']))
            self.rho = df_globals.iloc[0]['rho']
            self.gamma = df_globals.iloc[0]['gamma_home_advantage']
            
        # Load enriched profiles for structural inference
        from src.database.repository import SQLiteRepository
        repo = SQLiteRepository(self.db_path)
        self.profiles = {}
        all_alphas = np.array(list(self.attack.values()))
        all_betas = np.array(list(self.defense.values()))
        
        for t in self.attack.keys():
            enriched = repo.fetch_team_profile_enriched(t)
            alpha = enriched.get('alpha_attack', 1.0)
            beta = enriched.get('beta_defense', 1.0)
            
            # Metric normalization
            off_rating = float(np.searchsorted(np.sort(all_alphas), alpha) / len(all_alphas) * 100)
            def_rating = float((1 - np.searchsorted(np.sort(all_betas), beta) / len(all_betas)) * 100)
            
            self.profiles[t] = TeamProfile(
                name=t,
                alpha_attack=alpha,
                beta_defense=beta,
                expected_goals_scored=alpha * 1.0,
                expected_goals_conceded=1.0 * beta,
                offensive_rating=off_rating,
                defensive_rating=def_rating,
                fifa_rank=enriched.get('fifa_rank', 999),
                fifa_points=enriched.get('fifa_points', 0.0),
                elo_rating=enriched.get('elo_rating', 1500.0),
                elo_rank=enriched.get('elo_rank'),
                xg_fbref=enriched.get('xg'),
                possession_pct=enriched.get('possession_pct'),
                shots_per_90=enriched.get('shots_per_90'),
                save_pct=enriched.get('save_pct'),
                has_advanced_data=enriched.get('has_advanced_data', False)
            )

    # ─── CORE: Dixon-Coles Joint Probability Matrix ─────────────────────────

    @lru_cache(maxsize=4096)
    def joint_probability_matrix(self, team_h: str, team_a: str, neutral: bool = True,
                                  xg_factor_h: float = 1.0, xg_factor_a: float = 1.0) -> np.ndarray:
        """Generates the (max_goals x max_goals) joint probability matrix with Dixon-Coles correction.

        Args:
            xg_factor_h: Expected goals multiplier for the home team (e.g., 0.33 for extra time)
            xg_factor_a: Expected goals multiplier for the away team
        """
        prof_h = self.profiles.get(team_h)
        prof_a = self.profiles.get(team_a)
        
        alpha_h = prof_h.alpha_attack if prof_h else self.attack.get(team_h, 1.0)
        beta_h = prof_h.beta_defense if prof_h else self.defense.get(team_h, 1.0)
        alpha_a = prof_a.alpha_attack if prof_a else self.attack.get(team_a, 1.0)
        beta_a = prof_a.beta_defense if prof_a else self.defense.get(team_a, 1.0)

        gamma_val = 1.0 if neutral else self.gamma

        # 1. Baseline MLE Dixon-Coles Rates
        lmbda_base = alpha_h * beta_a * gamma_val * xg_factor_h
        mu_base = alpha_a * beta_h * xg_factor_a
        
        # 2. Bayesian Ensemble Structural Priors
        m_elo_h = 1.0
        m_elo_a = 1.0
        m_fbref_h = 1.0
        m_fbref_a = 1.0
        
        if prof_h and prof_a:
            # Elo Rating Prior (Log-Odds Differential, kappa_elo = 0.15)
            elo_diff = prof_h.elo_rating - prof_a.elo_rating
            m_elo_h = np.exp(0.15 * (elo_diff / 400.0))
            m_elo_a = np.exp(0.15 * (-elo_diff / 400.0))
            
            # FBref Advanced Structural Dominance Prior (kappa_fbref = 0.10)
            if prof_h.has_advanced_data and prof_a.has_advanced_data:
                # Possession Expectancy
                poss_total = prof_h.possession_pct + prof_a.possession_pct
                exp_poss_h = prof_h.possession_pct / poss_total if poss_total > 0 else 0.5
                exp_poss_a = 1.0 - exp_poss_h
                
                # xG Generation vs Opposition Keeper Resistance
                xg_avg = 1.3
                save_avg = 70.0
                save_a = prof_a.save_pct if prof_a.save_pct > 0 else save_avg
                save_h = prof_h.save_pct if prof_h.save_pct > 0 else save_avg
                
                xg_edge_h = (prof_h.xg_fbref / xg_avg) * (save_avg / save_a)
                xg_edge_a = (prof_a.xg_fbref / xg_avg) * (save_avg / save_h)
                
                # Convex Ensembling Multiplier
                m_fbref_h = max(0.5, 1.0 + 0.10 * ((exp_poss_h / 0.5) * xg_edge_h - 1.0))
                m_fbref_a = max(0.5, 1.0 + 0.10 * ((exp_poss_a / 0.5) * xg_edge_a - 1.0))
                
        # 3. Composite Expected Goals Rate
        lmbda = max(0.01, lmbda_base * m_elo_h * m_fbref_h)
        mu = max(0.01, mu_base * m_elo_a * m_fbref_a)

        prob_h = poisson.pmf(self.grid, lmbda).reshape(-1, 1)
        prob_a = poisson.pmf(self.grid, mu).reshape(1, -1)

        matrix = np.dot(prob_h, prob_a)

        # Dixon-Coles dependence correction for low-scoring match outcomes
        matrix[0, 0] *= (1 - lmbda * mu * self.rho)
        matrix[1, 0] *= (1 + lmbda * self.rho)
        matrix[0, 1] *= (1 + mu * self.rho)
        matrix[1, 1] *= (1 - self.rho)
        matrix = np.clip(matrix, 0, None)
        matrix /= np.sum(matrix)

        return matrix

    # ─── Analytical Probabilities ───────────────────────────────────────────

    def calculate_exact_probabilities(self, team_h: str, team_a: str, neutral: bool = True) -> MatchProbabilities:
        """Calculates the analytical probability space from the joint matrix."""
        matrix = self.joint_probability_matrix(team_h, team_a, neutral=neutral)
        marginal_h = matrix.sum(axis=1)
        marginal_a = matrix.sum(axis=0)

        return MatchProbabilities(
            home_win=float(np.tril(matrix, -1).sum()),
            draw=float(np.trace(matrix)),
            away_win=float(np.triu(matrix, 1).sum()),
            expected_goals_home=float(np.sum(marginal_h * self.grid)),
            expected_goals_away=float(np.sum(marginal_a * self.grid))
        )

    # ─── Comprehensive Match Analysis ───────────────────────────────────────

    def full_match_analysis(self, team_h: str, team_a: str, neutral: bool = True, n_top_scores: int = 6) -> MatchAnalysis:
        """Executes a full match analysis including probabilities, markets, and distributions."""
        matrix = self.joint_probability_matrix(team_h, team_a, neutral=neutral)
        marginal_h = matrix.sum(axis=1)
        marginal_a = matrix.sum(axis=0)

        # Baseline probabilities
        probs = MatchProbabilities(
            home_win=float(np.tril(matrix, -1).sum()),
            draw=float(np.trace(matrix)),
            away_win=float(np.triu(matrix, 1).sum()),
            expected_goals_home=float(np.sum(marginal_h * self.grid)),
            expected_goals_away=float(np.sum(marginal_a * self.grid))
        )

        # Over/Under: P(total_goals > threshold)
        total_goals_prob = {}
        for threshold in [0.5, 1.5, 2.5, 3.5, 4.5]:
            prob_over = 0.0
            for i in range(self.max_goals):
                for j in range(self.max_goals):
                    if (i + j) > threshold:
                        prob_over += matrix[i, j]
            total_goals_prob[str(threshold)] = float(prob_over)

        # BTTS: P(home >= 1 AND away >= 1)
        btts = float(matrix[1:, 1:].sum())

        # Top N most probable scorelines
        flat_idx = np.argsort(matrix.ravel())[::-1][:n_top_scores]
        top_scores = []
        for idx in flat_idx:
            h_goals, a_goals = divmod(idx, self.max_goals)
            top_scores.append(ScorePrediction(
                home_goals=int(h_goals),
                away_goals=int(a_goals),
                probability=float(matrix[h_goals, a_goals])
            ))

        return MatchAnalysis(
            probabilities=probs,
            over_under=total_goals_prob,
            btts=btts,
            most_likely_scores=top_scores,
            score_distribution_home=marginal_h,
            score_distribution_away=marginal_a,
            joint_matrix=matrix
        )

    # ─── Monte Carlo Score Sampling ─────────────────────────────────────────

    def sample_score(self, team_h: str, team_a: str, neutral: bool = True,
                     xg_factor_h: float = 1.0, xg_factor_a: float = 1.0) -> Tuple[int, int]:
        """Samples a discrete (home_goals, away_goals) scoreline from the Dixon-Coles joint distribution.
        
        Used by the Monte Carlo simulation engine to generate realistic tournament match outcomes.
        """
        matrix = self.joint_probability_matrix(team_h, team_a, neutral=neutral,
                                                xg_factor_h=xg_factor_h, xg_factor_a=xg_factor_a)
        flat_probs = matrix.ravel()
        idx = np.random.choice(len(flat_probs), p=flat_probs)
        h_goals, a_goals = divmod(idx, self.max_goals)
        return int(h_goals), int(a_goals)

    def team_profile(self, team: str) -> TeamProfile:
        """Retrieves the quantitative profile of a team for UI visualization."""
        return self.profiles.get(team, TeamProfile(
            name=team, alpha_attack=1.0, beta_defense=1.0, 
            expected_goals_scored=1.0, expected_goals_conceded=1.0,
            offensive_rating=50.0, defensive_rating=50.0
        ))

    def all_team_profiles(self, teams: List[str]) -> List[TeamProfile]:
        """Retrieves profiles for a list of teams."""
        return [self.team_profile(t) for t in teams]