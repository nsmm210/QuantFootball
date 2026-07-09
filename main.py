import logging
from src.config.settings import ModelConfig
from src.database.schema import SchemaManager
from src.database.etl_pipeline import ETLPipeline
from src.database.repository import SQLiteRepository
from src.models.dixon_coles import DixonColesMLE

# Configure logging with standard formatting
logging.basicConfig(
    level=logging.INFO, 
    format='%(asctime)s [%(levelname)s] [%(name)s] %(message)s'
)
logger = logging.getLogger("BackendMain")

def run_enterprise_pipeline():
    cfg = ModelConfig()
    
    # 1. Schema Initialization and Migrations
    logger.info("--- STARTING SCHEMA MIGRATION ---")
    schema_mgr = SchemaManager(cfg.db_path)
    schema_mgr.initialize_schema(force_recreate=False)
    
    # Validate schema readiness
    validation = schema_mgr.validate_schema()
    if not validation['valid']:
        logger.error(f"Failed to validate database schema. Missing tables: {validation['missing_tables']}")
        return
    logger.info(f"Schema successfully validated. Version: {validation['schema_version']}")

    # 2. Ingestion Pipeline (ETL: CSV, FIFA rankings, Elo, SoccerData)
    logger.info("--- STARTING ETL PHASE ---")
    etl = ETLPipeline(cfg.db_path, cfg.csv_url)
    etl.run_all()
    
    # 3. Training Data Extraction (Recent 5-6 year cycle)
    logger.info("--- FETCHING TRAINING DATA ---")
    repo = SQLiteRepository(cfg.db_path)
    df_train = repo.fetch_training_data(start_date='2019-01-01')
    logger.info(f"Training dataset ready: {len(df_train)} matches loaded.")
    
    # 4. Dixon-Coles MLE Training
    logger.info("--- STARTING DIXON-COLES MLE OPTIMIZATION ---")
    model = DixonColesMLE(time_decay=cfg.time_decay_xi, l2_penalty=cfg.l2_penalty_eta)
    
    # Scipy optimize minimizes the negative log-likelihood cost function.
    learned_params = model.fit(df_train, current_date=cfg.current_date)
    
    # 5. Result Serialization
    logger.info("--- SAVING PARAMETERS TO SQLITE ---")
    repo.save_model_parameters(
        attack=learned_params['attack'],
        defense=learned_params['defense'],
        rho=learned_params['rho'],
        gamma=learned_params['gamma']
    )
    
    # 6. Final Data Quality Report
    logger.info("--- FINAL DATA HEALTH REPORT ---")
    stats = schema_mgr.get_table_stats()
    for table, count in stats.items():
        logger.info(f"  * Table: {table:<25} | Records: {count:,}")
        
    dq_records = repo.get_data_quality_report()
    fails = [r for r in dq_records if r['check_result'] == 'fail']
    if fails:
        logger.warning(f"Detected {len(fails)} failures in data quality checks.")
    else:
        logger.info("All data quality checks passed successfully.")
        
    logger.info("Backend pipeline completed. Database is ready for API and Frontend consumption.")

if __name__ == "__main__":
    run_enterprise_pipeline()