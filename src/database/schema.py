"""
Enterprise-grade schema manager for the FIFA World Cup 2026 database.

Implements a star-schema design with:
- Dimension tables (teams, rankings, confederations)
- Fact tables (matches, team stats, shooting, keeper)
- Model tables (Dixon-Coles parameters)
- Metadata tables (ETL logs, data quality, data sources)

All tables use proper PRIMARY KEYS, FOREIGN KEYS, INDEXES, and CHECK constraints.
"""

import sqlite3
import logging
from typing import Optional

logger = logging.getLogger("SchemaManager")

# ─── Schema Version ────────────────────────────────────────────────────
SCHEMA_VERSION = "2.0.0"


# ─── DDL Statements ────────────────────────────────────────────────────

DDL_META_SCHEMA_VERSION = """
CREATE TABLE IF NOT EXISTS meta_schema_version (
    version         TEXT    NOT NULL,
    applied_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    description     TEXT
);
"""

DDL_DIM_CONFEDERATIONS = """
CREATE TABLE IF NOT EXISTS dim_confederations (
    confederation_code  TEXT PRIMARY KEY,
    confederation_name  TEXT NOT NULL,
    region              TEXT NOT NULL
);
"""

DDL_DIM_TEAMS = """
CREATE TABLE IF NOT EXISTS dim_teams (
    team_name               TEXT PRIMARY KEY,
    fifa_code               TEXT,
    confederation_code      TEXT,
    region                  TEXT,
    is_wc2026_qualified     INTEGER DEFAULT 0,
    team_nickname           TEXT,
    primary_color           TEXT,
    secondary_color         TEXT,
    created_at              TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at              TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (confederation_code) REFERENCES dim_confederations(confederation_code)
);
"""

DDL_DIM_FIFA_RANKINGS = """
CREATE TABLE IF NOT EXISTS dim_fifa_rankings (
    team_name       TEXT    NOT NULL,
    fifa_rank       INTEGER NOT NULL,
    fifa_points     REAL    NOT NULL,
    ranking_date    TEXT    NOT NULL,
    previous_rank   INTEGER,
    rank_change     INTEGER DEFAULT 0,
    PRIMARY KEY (team_name, ranking_date),
    CHECK (fifa_rank > 0),
    CHECK (fifa_points >= 0)
);
"""

DDL_DIM_ELO_RATINGS = """
CREATE TABLE IF NOT EXISTS dim_elo_ratings (
    team_name       TEXT    PRIMARY KEY,
    elo_rating      REAL    NOT NULL,
    elo_rank        INTEGER,
    matches_played  INTEGER DEFAULT 0,
    last_updated    TEXT    NOT NULL DEFAULT (datetime('now')),
    CHECK (elo_rating > 0)
);
"""

# ─── Enhanced Fact Tables ──────────────────────────────────────────────

DDL_FACT_MATCHES = """
CREATE TABLE IF NOT EXISTS fact_matches (
    match_id        INTEGER PRIMARY KEY AUTOINCREMENT,
    date            TEXT    NOT NULL,
    home_team       TEXT    NOT NULL,
    away_team       TEXT    NOT NULL,
    home_score      REAL,
    away_score      REAL,
    tournament      TEXT,
    city            TEXT,
    country         TEXT,
    neutral         INTEGER DEFAULT 0,
    -- Enriched columns (new)
    match_importance    REAL    DEFAULT 1.0,
    data_source         TEXT    DEFAULT 'github_csv',
    created_at          TEXT    NOT NULL DEFAULT (datetime('now')),
    CHECK (home_score >= 0 OR home_score IS NULL),
    CHECK (away_score >= 0 OR away_score IS NULL)
);
"""

DDL_FACT_TEAM_STATS = """
CREATE TABLE IF NOT EXISTS fact_team_stats (
    team_name           TEXT    NOT NULL,
    season              TEXT    NOT NULL,
    league              TEXT    NOT NULL,
    -- Standard Stats
    matches_played      INTEGER,
    wins                INTEGER,
    draws               INTEGER,
    losses              INTEGER,
    goals_for           INTEGER,
    goals_against       INTEGER,
    goal_difference     INTEGER,
    points              INTEGER,
    -- Advanced Metrics
    xg                  REAL,
    npxg                REAL,
    xg_assist           REAL,
    npxg_per_shot       REAL,
    possession_pct      REAL,
    -- Per 90 Metrics
    goals_per_90        REAL,
    assists_per_90      REAL,
    xg_per_90           REAL,
    xga_per_90          REAL,
    -- Metadata
    data_source         TEXT    DEFAULT 'fbref',
    scraped_at          TEXT    NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (team_name, season, league)
);
"""

DDL_FACT_SHOOTING_STATS = """
CREATE TABLE IF NOT EXISTS fact_shooting_stats (
    team_name           TEXT    NOT NULL,
    season              TEXT    NOT NULL,
    league              TEXT    NOT NULL,
    -- Shooting Volume
    shots_total         INTEGER,
    shots_on_target     INTEGER,
    sot_pct             REAL,
    shots_per_90        REAL,
    sot_per_90          REAL,
    -- Shooting Quality
    goals_per_shot      REAL,
    goals_per_sot       REAL,
    avg_shot_distance   REAL,
    -- Set Pieces
    free_kick_shots     INTEGER,
    penalty_kicks_made  INTEGER,
    penalty_kicks_att   INTEGER,
    pk_conversion_pct   REAL,
    -- Expected
    xg                  REAL,
    npxg                REAL,
    npxg_per_shot       REAL,
    xg_minus_goals      REAL,
    npxg_minus_npgoals  REAL,
    -- Metadata
    data_source         TEXT    DEFAULT 'fbref',
    scraped_at          TEXT    NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (team_name, season, league)
);
"""

DDL_FACT_KEEPER_STATS = """
CREATE TABLE IF NOT EXISTS fact_keeper_stats (
    team_name           TEXT    NOT NULL,
    season              TEXT    NOT NULL,
    league              TEXT    NOT NULL,
    -- Basic
    matches_played      INTEGER,
    goals_against       INTEGER,
    shots_on_target_against INTEGER,
    saves               INTEGER,
    save_pct            REAL,
    clean_sheets        INTEGER,
    clean_sheet_pct     REAL,
    -- Advanced (PSxG = Post-Shot Expected Goals)
    psxg                REAL,
    psxg_per_sot        REAL,
    psxg_minus_ga       REAL,
    -- Metadata
    data_source         TEXT    DEFAULT 'fbref',
    scraped_at          TEXT    NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (team_name, season, league)
);
"""

# ─── Model Tables (preserve existing schema) ──────────────────────────

DDL_MODEL_TEAM_PARAMETERS = """
CREATE TABLE IF NOT EXISTS model_team_parameters (
    team_name       TEXT    PRIMARY KEY,
    alpha_attack    REAL    NOT NULL,
    beta_defense    REAL    NOT NULL,
    last_trained    TEXT    NOT NULL DEFAULT (datetime('now')),
    CHECK (alpha_attack > 0),
    CHECK (beta_defense > 0)
);
"""

DDL_MODEL_GLOBAL_PARAMETERS = """
CREATE TABLE IF NOT EXISTS model_global_parameters (
    param_id                INTEGER PRIMARY KEY DEFAULT 1,
    rho                     REAL    NOT NULL,
    gamma_home_advantage    REAL    NOT NULL,
    training_samples        INTEGER,
    training_date           TEXT    NOT NULL DEFAULT (datetime('now')),
    convergence_status      TEXT    DEFAULT 'unknown'
);
"""

# ─── Metadata / Audit Tables ──────────────────────────────────────────

DDL_META_DATA_SOURCES = """
CREATE TABLE IF NOT EXISTS meta_data_sources (
    source_id       INTEGER PRIMARY KEY AUTOINCREMENT,
    source_name     TEXT    NOT NULL UNIQUE,
    source_url      TEXT,
    source_type     TEXT    NOT NULL DEFAULT 'scraper',
    last_scraped    TEXT,
    record_count    INTEGER DEFAULT 0,
    status          TEXT    DEFAULT 'active',
    created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    CHECK (source_type IN ('csv', 'scraper', 'api', 'static', 'computed'))
);
"""

DDL_META_ETL_LOG = """
CREATE TABLE IF NOT EXISTS meta_etl_log (
    run_id              INTEGER PRIMARY KEY AUTOINCREMENT,
    pipeline_name       TEXT    NOT NULL,
    stage               TEXT    NOT NULL,
    status              TEXT    NOT NULL DEFAULT 'started',
    records_processed   INTEGER DEFAULT 0,
    records_skipped     INTEGER DEFAULT 0,
    records_failed      INTEGER DEFAULT 0,
    duration_seconds    REAL,
    error_message       TEXT,
    started_at          TEXT    NOT NULL DEFAULT (datetime('now')),
    completed_at        TEXT,
    CHECK (status IN ('started', 'running', 'completed', 'failed', 'skipped'))
);
"""

DDL_META_DATA_QUALITY = """
CREATE TABLE IF NOT EXISTS meta_data_quality (
    check_id        INTEGER PRIMARY KEY AUTOINCREMENT,
    table_name      TEXT    NOT NULL,
    check_name      TEXT    NOT NULL,
    check_type      TEXT    NOT NULL,
    check_result    TEXT    NOT NULL,
    details         TEXT,
    checked_at      TEXT    NOT NULL DEFAULT (datetime('now')),
    CHECK (check_type IN ('completeness', 'uniqueness', 'validity', 'consistency', 'freshness')),
    CHECK (check_result IN ('pass', 'fail', 'warning'))
);
"""

# ─── Indexes ───────────────────────────────────────────────────────────

INDEXES = [
    "CREATE INDEX IF NOT EXISTS idx_fact_matches_date ON fact_matches(date);",
    "CREATE INDEX IF NOT EXISTS idx_fact_matches_home ON fact_matches(home_team);",
    "CREATE INDEX IF NOT EXISTS idx_fact_matches_away ON fact_matches(away_team);",
    "CREATE INDEX IF NOT EXISTS idx_fact_matches_tournament ON fact_matches(tournament);",
    "CREATE INDEX IF NOT EXISTS idx_fact_matches_source ON fact_matches(data_source);",
    "CREATE INDEX IF NOT EXISTS idx_fact_team_stats_team ON fact_team_stats(team_name);",
    "CREATE INDEX IF NOT EXISTS idx_fact_team_stats_league ON fact_team_stats(league);",
    "CREATE INDEX IF NOT EXISTS idx_fact_shooting_team ON fact_shooting_stats(team_name);",
    "CREATE INDEX IF NOT EXISTS idx_fact_keeper_team ON fact_keeper_stats(team_name);",
    "CREATE INDEX IF NOT EXISTS idx_dim_rankings_team ON dim_fifa_rankings(team_name);",
    "CREATE INDEX IF NOT EXISTS idx_dim_rankings_date ON dim_fifa_rankings(ranking_date);",
    "CREATE INDEX IF NOT EXISTS idx_etl_log_pipeline ON meta_etl_log(pipeline_name);",
    "CREATE INDEX IF NOT EXISTS idx_etl_log_status ON meta_etl_log(status);",
    "CREATE INDEX IF NOT EXISTS idx_dq_table ON meta_data_quality(table_name);",
]

# ─── All DDL in execution order ────────────────────────────────────────

ALL_DDL = [
    DDL_META_SCHEMA_VERSION,
    DDL_DIM_CONFEDERATIONS,
    DDL_DIM_TEAMS,
    DDL_DIM_FIFA_RANKINGS,
    DDL_DIM_ELO_RATINGS,
    DDL_FACT_MATCHES,
    DDL_FACT_TEAM_STATS,
    DDL_FACT_SHOOTING_STATS,
    DDL_FACT_KEEPER_STATS,
    DDL_MODEL_TEAM_PARAMETERS,
    DDL_MODEL_GLOBAL_PARAMETERS,
    DDL_META_DATA_SOURCES,
    DDL_META_ETL_LOG,
    DDL_META_DATA_QUALITY,
]


class SchemaManager:
    """Manages database schema creation, migration, and validation."""

    def __init__(self, db_path: str):
        self.db_path = db_path

    def initialize_schema(self, force_recreate: bool = False) -> None:
        """Create all tables, indexes, and seed data.

        Args:
            force_recreate: If True, drops all tables before recreating.
                            Use with caution — destroys all data.
        """
        logger.info("--- SCHEMA MANAGER: Initializing database schema ---")

        with sqlite3.connect(self.db_path) as conn:
            conn.execute("PRAGMA journal_mode=WAL;")
            conn.execute("PRAGMA foreign_keys=ON;")

            if force_recreate:
                self._drop_all_tables(conn)

            # Migrate existing fact_matches if it exists without match_id PK
            self._migrate_fact_matches_if_needed(conn)

            # Create all tables
            for ddl in ALL_DDL:
                conn.executescript(ddl)
            logger.info(f"Verified {len(ALL_DDL)} tables.")

            # Create indexes
            for idx_sql in INDEXES:
                conn.execute(idx_sql)
            logger.info(f"Verified {len(INDEXES)} indexes.")

            # Seed confederation data
            self._seed_confederations(conn)

            # Record schema version
            self._record_version(conn)

            conn.commit()
            logger.info(f"Schema v{SCHEMA_VERSION} initialized successfully.")

    def _migrate_fact_matches_if_needed(self, conn: sqlite3.Connection) -> None:
        """Migrate the old fact_matches table (no PK, no enriched columns) to the new schema."""
        cursor = conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='fact_matches'"
        )
        if cursor.fetchone() is None:
            return  # Table doesn't exist yet, nothing to migrate

        # Check if migration is needed by looking for the match_id column
        columns = [row[1] for row in conn.execute("PRAGMA table_info(fact_matches)").fetchall()]
        if 'match_id' in columns:
            return  # Already migrated

        logger.info("Migrating fact_matches to new schema (adding match_id PK and enriched columns)...")

        conn.executescript("""
            ALTER TABLE fact_matches RENAME TO _fact_matches_old;
        """)

        conn.executescript(DDL_FACT_MATCHES)

        conn.execute("""
            INSERT INTO fact_matches (date, home_team, away_team, home_score, away_score,
                                      tournament, city, country, neutral, data_source)
            SELECT date, home_team, away_team, home_score, away_score,
                   tournament, city, country, neutral, 'github_csv'
            FROM _fact_matches_old;
        """)

        count = conn.execute("SELECT COUNT(*) FROM fact_matches").fetchone()[0]
        conn.execute("DROP TABLE _fact_matches_old;")
        logger.info(f"Migrated {count} matches to new schema.")

    def _drop_all_tables(self, conn: sqlite3.Connection) -> None:
        """Drop all application tables (for force recreate)."""
        tables = conn.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
        ).fetchall()
        for (table,) in tables:
            conn.execute(f"DROP TABLE IF EXISTS {table}")
        logger.warning(f"Dropped {len(tables)} tables (force_recreate=True).")

    def _seed_confederations(self, conn: sqlite3.Connection) -> None:
        """Seed the confederations dimension table."""
        confederations = [
            ('UEFA', 'Union of European Football Associations', 'Europe'),
            ('CONMEBOL', 'Confederación Sudamericana de Fútbol', 'South America'),
            ('CONCACAF', 'Confederation of North, Central America and Caribbean Association Football', 'North/Central America'),
            ('CAF', 'Confederation of African Football', 'Africa'),
            ('AFC', 'Asian Football Confederation', 'Asia'),
            ('OFC', 'Oceania Football Confederation', 'Oceania'),
        ]
        conn.executemany(
            "INSERT OR IGNORE INTO dim_confederations (confederation_code, confederation_name, region) VALUES (?, ?, ?)",
            confederations
        )

    def _record_version(self, conn: sqlite3.Connection) -> None:
        """Record the current schema version."""
        existing = conn.execute(
            "SELECT version FROM meta_schema_version WHERE version = ?", (SCHEMA_VERSION,)
        ).fetchone()
        if not existing:
            conn.execute(
                "INSERT INTO meta_schema_version (version, description) VALUES (?, ?)",
                (SCHEMA_VERSION, "Enterprise schema with soccerdata integration, star-schema design")
            )

    def validate_schema(self) -> dict:
        """Validate that all expected tables and indexes exist.

        Returns:
            dict with 'tables' (list), 'indexes' (list), 'valid' (bool)
        """
        with sqlite3.connect(self.db_path) as conn:
            tables = [row[0] for row in conn.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
            ).fetchall()]
            indexes = [row[0] for row in conn.execute(
                "SELECT name FROM sqlite_master WHERE type='index' AND name NOT LIKE 'sqlite_%' ORDER BY name"
            ).fetchall()]

            expected_tables = {
                'meta_schema_version', 'dim_confederations', 'dim_teams',
                'dim_fifa_rankings', 'dim_elo_ratings',
                'fact_matches', 'fact_team_stats', 'fact_shooting_stats', 'fact_keeper_stats',
                'model_team_parameters', 'model_global_parameters',
                'meta_data_sources', 'meta_etl_log', 'meta_data_quality'
            }

            missing = expected_tables - set(tables)
            is_valid = len(missing) == 0

            return {
                'tables': tables,
                'indexes': indexes,
                'missing_tables': list(missing),
                'valid': is_valid,
                'schema_version': SCHEMA_VERSION
            }

    def get_table_stats(self) -> dict:
        """Get row counts for all tables."""
        with sqlite3.connect(self.db_path) as conn:
            tables = [row[0] for row in conn.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
            ).fetchall()]
            stats = {}
            for table in tables:
                count = conn.execute(f"SELECT COUNT(*) FROM [{table}]").fetchone()[0]
                stats[table] = count
            return stats
