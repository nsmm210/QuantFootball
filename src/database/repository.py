import sqlite3
import pandas as pd
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime

logger = logging.getLogger("SQLiteRepository")

class SQLiteRepository:
    def __init__(self, db_path: str):
        self.db_path = db_path

    def update_historical_data(self, csv_url: str):
        """Downloads the master dataset and updates the fact_matches table.
        
        Note: This is maintained for backward compatibility, but runs through the ETL pipeline model.
        """
        logger.info("Downloading historical dataset from GitHub...")
        df = pd.read_csv(csv_url)
        df['date'] = pd.to_datetime(df['date'])
        
        # Filter invalid or future matches
        df = df.dropna(subset=['home_score', 'away_score'])
        df = df[df['date'] <= pd.Timestamp.now()]
        df['neutral'] = df['neutral'].astype(int)
        
        with sqlite3.connect(self.db_path) as conn:
            # Drop and replace fact_matches (maintaining backward compatibility)
            df.to_sql('fact_matches', conn, if_exists='replace', index=False)
        logger.info(f"Database populated: {len(df)} historical matches registered.")

    def fetch_training_data(self, start_date: str = '2018-01-01') -> pd.DataFrame:
        """Extracts the modern data universe for model training."""
        query = "SELECT date, home_team, away_team, home_score, away_score, neutral FROM fact_matches WHERE date >= ?"
        with sqlite3.connect(self.db_path) as conn:
            return pd.read_sql_query(query, conn, params=(start_date,))

    def save_model_parameters(self, attack: dict, defense: dict, rho: float, gamma: float):
        """Persists the trained Dixon-Coles parameters for frontend consumption."""
        data = []
        for team in attack.keys():
            data.append({
                'team_name': team,
                'alpha_attack': attack[team],
                'beta_defense': defense.get(team, 1.0),
                'last_trained': datetime.now().isoformat()
            })
        
        df_params = pd.DataFrame(data)
        # Create global parameters table
        df_globals = pd.DataFrame([{
            'param_id': 1,
            'rho': rho,
            'gamma_home_advantage': gamma,
            'training_samples': len(data),
            'training_date': datetime.now().isoformat(),
            'convergence_status': 'optimal'
        }])
        
        with sqlite3.connect(self.db_path) as conn:
            df_params.to_sql('model_team_parameters', conn, if_exists='replace', index=False)
            df_globals.to_sql('model_global_parameters', conn, if_exists='replace', index=False)
        logger.info("Mathematical parameters successfully serialized to SQLite.")

    # ─── ENRICHED QUERY METHODS (Enterprise Edition) ──────────────────────────

    def fetch_fifa_ranking(self, team_name: str) -> Optional[Dict[str, Any]]:
        """Fetch latest FIFA rank and points for a team."""
        query = """
            SELECT fifa_rank, fifa_points, ranking_date, previous_rank, rank_change
            FROM dim_fifa_rankings
            WHERE team_name = ?
            ORDER BY ranking_date DESC
            LIMIT 1
        """
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            row = cursor.execute(query, (team_name,)).fetchone()
            if row:
                return dict(row)
        return None

    def fetch_elo_rating(self, team_name: str) -> Optional[Dict[str, Any]]:
        """Fetch calculated Elo rating and ELO rank for a team."""
        query = """
            SELECT elo_rating, elo_rank, matches_played, last_updated
            FROM dim_elo_ratings
            WHERE team_name = ?
        """
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            row = cursor.execute(query, (team_name,)).fetchone()
            if row:
                return dict(row)
        return None

    def fetch_team_advanced_stats(self, team_name: str) -> Dict[str, Any]:
        """Fetch advanced metrics (standard, shooting, keeper) from FBref tables."""
        stats = {
            'team_name': team_name,
            'xg': None,
            'npxg': None,
            'possession_pct': None,
            'shots_per_90': None,
            'sot_pct': None,
            'goals_against': None,
            'save_pct': None,
            'clean_sheets': None,
            'has_advanced_data': False
        }

        # Query stats from fact tables
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()

            # 1. Standard stats
            row_std = cursor.execute(
                """
                SELECT xg, npxg, possession_pct 
                FROM fact_team_stats 
                WHERE team_name = ? 
                ORDER BY season DESC LIMIT 1
                """, 
                (team_name,)
            ).fetchone()
            
            if row_std:
                stats['xg'] = row_std['xg']
                stats['npxg'] = row_std['npxg']
                stats['possession_pct'] = row_std['possession_pct']
                stats['has_advanced_data'] = True

            # 2. Shooting stats
            row_sht = cursor.execute(
                """
                SELECT shots_per_90, sot_pct 
                FROM fact_shooting_stats 
                WHERE team_name = ? 
                ORDER BY season DESC LIMIT 1
                """, 
                (team_name,)
            ).fetchone()
            
            if row_sht:
                stats['shots_per_90'] = row_sht['shots_per_90']
                stats['sot_pct'] = row_sht['sot_pct']
                stats['has_advanced_data'] = True

            # 3. Keeper stats
            row_kp = cursor.execute(
                """
                SELECT goals_against, save_pct, clean_sheets 
                FROM fact_keeper_stats 
                WHERE team_name = ? 
                ORDER BY season DESC LIMIT 1
                """, 
                (team_name,)
            ).fetchone()
            
            if row_kp:
                stats['goals_against'] = row_kp['goals_against']
                stats['save_pct'] = row_kp['save_pct']
                stats['clean_sheets'] = row_kp['clean_sheets']
                stats['has_advanced_data'] = True

        return stats

    def fetch_team_profile_enriched(self, team_name: str) -> Dict[str, Any]:
        """Combine all parameters, Elo, FIFA ranks, and advanced stats into one comprehensive profile."""
        profile = {
            'team_name': team_name,
            'alpha_attack': 1.0,
            'beta_defense': 1.0,
            'fifa_rank': 999,
            'fifa_points': 0.0,
            'elo_rating': 1500.0,
            'elo_rank': None,
            'xg': None,
            'possession_pct': None,
            'shots_per_90': None,
            'save_pct': None,
            'has_advanced_data': False
        }

        # 1. Dixon-Coles parameters
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            row_dc = cursor.execute(
                "SELECT alpha_attack, beta_defense FROM model_team_parameters WHERE team_name = ?", 
                (team_name,)
            ).fetchone()
            if row_dc:
                profile['alpha_attack'] = row_dc['alpha_attack']
                profile['beta_defense'] = row_dc['beta_defense']

        # 2. FIFA Rank
        fifa = self.fetch_fifa_ranking(team_name)
        if fifa:
            profile['fifa_rank'] = fifa['fifa_rank']
            profile['fifa_points'] = fifa['fifa_points']

        # 3. ELO rating
        elo = self.fetch_elo_rating(team_name)
        if elo:
            profile['elo_rating'] = elo['elo_rating']
            profile['elo_rank'] = elo['elo_rank']

        # 4. Advanced stats
        adv = self.fetch_team_advanced_stats(team_name)
        if adv['has_advanced_data']:
            profile['xg'] = adv['xg']
            profile['possession_pct'] = adv['possession_pct']
            profile['shots_per_90'] = adv['shots_per_90']
            profile['save_pct'] = adv['save_pct']
            profile['has_advanced_data'] = True

        return profile

    def get_data_quality_report(self) -> List[Dict[str, Any]]:
        """Fetch all recorded data quality audits."""
        query = """
            SELECT table_name, check_name, check_type, check_result, details, checked_at
            FROM meta_data_quality
            ORDER BY checked_at DESC
            LIMIT 50
        """
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            rows = cursor.execute(query).fetchall()
            return [dict(r) for r in rows]

    def get_etl_logs(self) -> List[Dict[str, Any]]:
        """Fetch ETL run logs."""
        query = """
            SELECT run_id, pipeline_name, stage, status, records_processed, duration_seconds, error_message, started_at
            FROM meta_etl_log
            ORDER BY started_at DESC
            LIMIT 30
        """
        with sqlite3.connect(self.db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.cursor()
            rows = cursor.execute(query).fetchall()
            return [dict(r) for r in rows]