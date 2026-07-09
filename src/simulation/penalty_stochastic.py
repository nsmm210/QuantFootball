import numpy as np
from dataclasses import dataclass
from typing import Tuple


@dataclass
class KnockoutResult:
    """Comprehensive result of a knockout match."""
    home_team: str
    away_team: str
    winner: str
    loser: str
    home_goals_90: int
    away_goals_90: int
    home_goals_et: int  # Extra time goals (0 if not played)
    away_goals_et: int
    penalty_winner: str  # Empty string if no penalties were played
    resolution: str  # 'regular_time' | 'extra_time' | 'penalties'

    @property
    def score_display(self) -> str:
        """Formatted score string for UI presentation."""
        base = f"{self.home_goals_90}-{self.away_goals_90}"
        if self.resolution == 'regular_time':
            return base
        elif self.resolution == 'extra_time':
            total_h = self.home_goals_90 + self.home_goals_et
            total_a = self.away_goals_90 + self.away_goals_et
            return f"{total_h}-{total_a} (AET)"
        else:
            total_h = self.home_goals_90 + self.home_goals_et
            total_a = self.away_goals_90 + self.away_goals_et
            return f"{total_h}-{total_a} (Pen)"


class RealisticPenaltySimulator:
    def __init__(self, hierarchy_points: dict):
        self.hierarchy = hierarchy_points
        self.base_conversion = 0.75

    def simulate_shootout(self, team_a: str, team_b: str) -> str:
        """Shot-by-shot simulation with early termination and sudden death mechanics."""
        pts_a = self.hierarchy.get(team_a, 1600)
        pts_b = self.hierarchy.get(team_b, 1600)

        # Calculate psychological advantage factor based on team hierarchy
        delta = (pts_a - pts_b) / 4000.0
        p_a = np.clip(self.base_conversion + delta, 0.55, 0.88)
        p_b = np.clip(self.base_conversion - delta, 0.55, 0.88)

        score_a, score_b = 0, 0
        shots_a, shots_b = 0, 0

        # Regular shootout phase (first 5 shots per team)
        for _ in range(5):
            if np.random.rand() < p_a: score_a += 1
            shots_a += 1
            if score_a > score_b + (5 - shots_b): return team_a
            if score_b > score_a + (5 - shots_a): return team_b

            if np.random.rand() < p_b: score_b += 1
            shots_b += 1
            if score_a > score_b + (5 - shots_b): return team_a
            if score_b > score_a + (5 - shots_a): return team_b

        # Sudden death phase with progressive mental fatigue multiplier
        fatigue = 0.97
        while True:
            p_a *= fatigue
            p_b *= fatigue
            goal_a = 1 if np.random.rand() < p_a else 0
            goal_b = 1 if np.random.rand() < p_b else 0

            if goal_a > goal_b: return team_a
            if goal_b > goal_a: return team_b


class KnockoutMatchSimulator:
    """Simulates a complete knockout match progression:
    90m Regular Time -> 30m Extra Time (with fatigue scaling) -> Penalty Shootout.
    
    Utilizes Dixon-Coles score sampling to generate realistic match outcomes.
    """

    # Extra time modifier: 30 min / 90 min = 0.333, adjusted downward for fatigue -> ~0.28
    EXTRA_TIME_XG_FACTOR = 0.28

    def __init__(self, inference_engine, penalty_simulator: RealisticPenaltySimulator):
        self.engine = inference_engine
        self.penalty_sim = penalty_simulator

    def simulate(self, team_h: str, team_a: str) -> KnockoutResult:
        """Simulates a full knockout match."""
        # --- Regular Time (90m) ---
        h90, a90 = self.engine.sample_score(team_h, team_a)

        if h90 != a90:
            winner = team_h if h90 > a90 else team_a
            loser = team_a if h90 > a90 else team_h
            return KnockoutResult(
                home_team=team_h, away_team=team_a,
                winner=winner, loser=loser,
                home_goals_90=h90, away_goals_90=a90,
                home_goals_et=0, away_goals_et=0,
                penalty_winner='', resolution='regular_time'
            )

        # --- Extra Time (30m with fatigue) ---
        het, aet = self.engine.sample_score(
            team_h, team_a,
            xg_factor_h=self.EXTRA_TIME_XG_FACTOR,
            xg_factor_a=self.EXTRA_TIME_XG_FACTOR
        )

        if het != aet:
            winner = team_h if het > aet else team_a
            loser = team_a if het > aet else team_h
            return KnockoutResult(
                home_team=team_h, away_team=team_a,
                winner=winner, loser=loser,
                home_goals_90=h90, away_goals_90=a90,
                home_goals_et=het, away_goals_et=aet,
                penalty_winner='', resolution='extra_time'
            )

        # --- Penalty Shootout ---
        pen_winner = self.penalty_sim.simulate_shootout(team_h, team_a)
        pen_loser = team_a if pen_winner == team_h else team_h
        return KnockoutResult(
            home_team=team_h, away_team=team_a,
            winner=pen_winner, loser=pen_loser,
            home_goals_90=h90, away_goals_90=a90,
            home_goals_et=het, away_goals_et=aet,
            penalty_winner=pen_winner, resolution='penalties'
        )