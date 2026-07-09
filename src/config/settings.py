from dataclasses import dataclass, field
from typing import Dict, List
from datetime import datetime

@dataclass(frozen=True)
class ModelConfig:
    # Database Configuration
    db_path: str = "fifa_world_cup_2026.db"
    csv_url: str = "https://raw.githubusercontent.com/martj42/international_results/master/results.csv"
    
    # Mathematical Model Parameters
    time_decay_xi: float = 0.0015  # Time-decay penalty for older matches
    l2_penalty_eta: float = 0.05   # L2 Regularization to prevent overfitting
    max_goals_grid: int = 12       # Analytical probability matrix boundary (0-11 goals)
    
    # Simulation Anchor Date
    current_date: datetime = datetime(2026, 7, 8)
    
    # Target Teams for Simulation Universe
    target_teams: List[str] = field(default_factory=lambda: [
        'France', 'Morocco', 'Spain', 'Belgium', 'Norway', 'England', 'Argentina', 'Switzerland'
    ])
    
    # Static Hierarchy Points (used for psychological advantage in stochastic models)
    # Corresponds to FIFA ranking points as of July 2026
    hierarchy_points: Dict[str, int] = field(default_factory=lambda: {
        'Argentina': 1860, 
        'France': 1840, 
        'England': 1798, 
        'Belgium': 1785,
        'Spain': 1810, 
        'Morocco': 1665, 
        'Switzerland': 1615, 
        'Norway': 1540
    })

    # SoccerData & Scraper Configs
    fbref_wc_leagues: List[str] = field(default_factory=lambda: ['INT-World Cup'])
    fbref_wc_seasons: List[str] = field(default_factory=lambda: ['2022'])
    
    fbref_club_leagues: List[str] = field(default_factory=lambda: [
        'ENG-Premier League', 'ESP-La Liga'
    ])
    fbref_club_seasons: List[str] = field(default_factory=lambda: ['23-24'])

    # Elo configuration
    elo_k_factor_default: float = 30.0
    elo_home_advantage: float = 100.0