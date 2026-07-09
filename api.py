import os
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Optional
import time

from src.models.inference import ProbabilisticInference
from src.database.repository import SQLiteRepository
from src.simulation.penalty_stochastic import RealisticPenaltySimulator

app = FastAPI(title="MontecarloMundial API", version="2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = "fifa_world_cup_2026.db"
if not os.path.exists(DB_PATH):
    raise RuntimeError(f"Database {DB_PATH} not found!")

# Initialize singleton inference engine
inference_engine = ProbabilisticInference(DB_PATH)
repo = SQLiteRepository(DB_PATH)

# Initialize penalty simulator with Elo-derived hierarchy for draw resolution
_hierarchy = {t: int(inference_engine.profiles[t].elo_rating) for t in inference_engine.profiles}
penalty_sim = RealisticPenaltySimulator(_hierarchy)

# Models
class TeamResponse(BaseModel):
    name: str
    alpha_attack: float
    beta_defense: float
    offensive_rating: float
    defensive_rating: float
    fifa_rank: int
    elo_rating: float
    xg_fbref: Optional[float]
    possession_pct: Optional[float]
    has_advanced_data: bool
    is_wc2026: bool = False

WC2026_TEAMS = {
    "Argentina", "France", "Spain", "England", "Brazil", "Portugal", "Netherlands", "Germany",
    "Italy", "Uruguay", "Colombia", "Croatia", "Morocco", "USA", "Mexico", "Canada",
    "Switzerland", "Japan", "Senegal", "Iran", "Denmark", "South Korea", "Australia", "Ecuador",
    "Ukraine", "Poland", "Serbia", "Peru", "Chile", "Sweden", "Wales", "Hungary", "Austria",
    "Tunisia", "Algeria", "Egypt", "Nigeria", "Cameroon", "Mali", "Ivory Coast", "Saudi Arabia",
    "Qatar", "Iraq", "Panama", "Costa Rica", "Jamaica", "New Zealand", "Norway", "Belgium", "Turkey"
}

class MatchRequest(BaseModel):
    team_h: str
    team_a: str
    neutral: bool = True

class SimulateTournamentRequest(BaseModel):
    iterations: int = 100
    bracket: Dict[str, str]  # e.g., "qf_1_h": "Spain", "qf_1_a": "Germany", etc.

@app.get("/teams", response_model=List[TeamResponse])
def get_teams():
    """Returns a list of all team profiles."""
    profiles = inference_engine.all_team_profiles(list(inference_engine.attack.keys()))
    # Sort by Elo rating descending
    profiles.sort(key=lambda x: x.elo_rating, reverse=True)
    
    # Map to Pydantic and add WC flag
    response = []
    for p in profiles:
        r = TeamResponse(
            name=p.name, alpha_attack=p.alpha_attack, beta_defense=p.beta_defense,
            offensive_rating=p.offensive_rating, defensive_rating=p.defensive_rating,
            fifa_rank=p.fifa_rank, elo_rating=p.elo_rating, xg_fbref=p.xg_fbref,
            possession_pct=p.possession_pct, has_advanced_data=p.has_advanced_data,
            is_wc2026=(p.name in WC2026_TEAMS)
        )
        response.append(r)
    return response

@app.post("/match/analyze")
def analyze_match(req: MatchRequest):
    """Perform a full Bayesian analysis of a match between two teams."""
    if req.team_h not in inference_engine.attack or req.team_a not in inference_engine.attack:
        raise HTTPException(status_code=404, detail="Team not found in database")
        
    analysis = inference_engine.full_match_analysis(req.team_h, req.team_a, neutral=req.neutral)
    
    # We serialize the Numpy arrays to lists
    return {
        "probabilities": analysis.probabilities.__dict__,
        "over_under": analysis.over_under,
        "btts": analysis.btts,
        "most_likely_scores": [{"home": s.home_goals, "away": s.away_goals, "prob": s.probability} for s in analysis.most_likely_scores],
        "score_distribution_home": analysis.score_distribution_home.tolist(),
        "score_distribution_away": analysis.score_distribution_away.tolist(),
        "joint_matrix": analysis.joint_matrix.tolist()
    }

@app.post("/simulate/most_likely_path")
def simulate_most_likely_path(req: SimulateTournamentRequest):
    """Simulates the DETERMINISTIC Maximum Likelihood path of the tournament."""
    try:
        qf_matchups = [
            (req.bracket['qf_1_h'], req.bracket['qf_1_a']),
            (req.bracket['qf_2_h'], req.bracket['qf_2_a']),
            (req.bracket['qf_3_h'], req.bracket['qf_3_a']),
            (req.bracket['qf_4_h'], req.bracket['qf_4_a'])
        ]
    except KeyError:
        raise HTTPException(status_code=400, detail="Invalid bracket format")
        
    def sim_match(h, a, stage):
        analysis = inference_engine.full_match_analysis(h, a, neutral=True)
        h_prob = analysis.probabilities.home_win + 0.5 * analysis.probabilities.draw
        a_prob = analysis.probabilities.away_win + 0.5 * analysis.probabilities.draw
        
        winner = h if h_prob > a_prob else a
        
        # Most likely score
        best_score = analysis.most_likely_scores[0]
        hg, ag = best_score.home_goals, best_score.away_goals
        
        is_et = False
        is_pen = False
        pen_score = ""
        
        # If the most likely 90m score is a draw, the winner advances via penalties for simplicity
        if hg == ag:
            is_pen = True
            pen_score = "5-4" if winner == h else "4-5"
            
        return {
            "home": h, "away": a, 
            "score": f"{hg} - {ag}",
            "is_et": is_et, "is_pen": is_pen, "pen_score": pen_score,
            "winner": winner,
            "home_prob": h_prob,
            "away_prob": a_prob
        }

    bracket_result = {"qf": [], "sf": [], "final": None, "champion": ""}
    
    # QF
    sf_teams = []
    for h, a in qf_matchups:
        res = sim_match(h, a, "QF")
        bracket_result["qf"].append(res)
        sf_teams.append(res["winner"])
        
    # SF
    final_teams = []
    for i in range(0, 4, 2):
        res = sim_match(sf_teams[i], sf_teams[i+1], "SF")
        bracket_result["sf"].append(res)
        final_teams.append(res["winner"])
        
    # Final
    res_final = sim_match(final_teams[0], final_teams[1], "Final")
    bracket_result["final"] = res_final
    bracket_result["champion"] = res_final["winner"]
    
    return {"status": "success", "bracket": bracket_result}

@app.post("/simulate")
def simulate_tournament(req: SimulateTournamentRequest):
    """Simulates the tournament bracket using Monte Carlo."""
    start_time = time.time()
    
    results = {
        "champion": {},
        "finalist": {},
        "semifinalist": {},
        "gf": {},
        "ga": {},
        "matches": {}
    }
    
    try:
        qf_matchups = [
            (req.bracket['qf_1_h'], req.bracket['qf_1_a']),
            (req.bracket['qf_2_h'], req.bracket['qf_2_a']),
            (req.bracket['qf_3_h'], req.bracket['qf_3_a']),
            (req.bracket['qf_4_h'], req.bracket['qf_4_a'])
        ]
    except KeyError:
        raise HTTPException(status_code=400, detail="Invalid bracket format")
        
    def record_match(h, a, hg, ag):
        results["gf"][h] = results["gf"].get(h, 0) + hg
        results["ga"][h] = results["ga"].get(h, 0) + ag
        results["matches"][h] = results["matches"].get(h, 0) + 1
        results["gf"][a] = results["gf"].get(a, 0) + ag
        results["ga"][a] = results["ga"].get(a, 0) + hg
        results["matches"][a] = results["matches"].get(a, 0) + 1



    for _ in range(req.iterations):
        # Quarter Finals
        sf_teams = []
        for home, away in qf_matchups:
            h_goals, a_goals = inference_engine.sample_score(home, away, neutral=True)
            record_match(home, away, h_goals, a_goals)
            
            if h_goals > a_goals: sf_teams.append(home)
            elif a_goals > h_goals: sf_teams.append(away)
            else:
                sf_teams.append(penalty_sim.simulate_shootout(home, away))
                
        for t in sf_teams:
            results["semifinalist"][t] = results["semifinalist"].get(t, 0) + 1
            
        # Semi Finals
        final_teams = []
        for i in range(0, 4, 2):
            home, away = sf_teams[i], sf_teams[i+1]
            h_goals, a_goals = inference_engine.sample_score(home, away, neutral=True)
            record_match(home, away, h_goals, a_goals)
            
            if h_goals > a_goals: final_teams.append(home)
            elif a_goals > h_goals: final_teams.append(away)
            else:
                final_teams.append(penalty_sim.simulate_shootout(home, away))
                
        for t in final_teams:
            results["finalist"][t] = results["finalist"].get(t, 0) + 1
            
        # Final
        home, away = final_teams[0], final_teams[1]
        h_goals, a_goals = inference_engine.sample_score(home, away, neutral=True)
        record_match(home, away, h_goals, a_goals)
        
        champion = home if h_goals > a_goals else (away if a_goals > h_goals else penalty_sim.simulate_shootout(home, away))
        results["champion"][champion] = results["champion"].get(champion, 0) + 1
        
    def to_pct(counts):
        return {k: (v / req.iterations) * 100 for k, v in sorted(counts.items(), key=lambda item: item[1], reverse=True)}

    def to_avg(counts):
        return {k: round(v / results["matches"][k], 2) for k, v in counts.items()}

    duration = time.time() - start_time
    
    return {
        "status": "success",
        "iterations": req.iterations,
        "duration_seconds": round(duration, 3),
        "results": {
            "champion": to_pct(results["champion"]),
            "finalist": to_pct(results["finalist"]),
            "semifinalist": to_pct(results["semifinalist"]),
            "avg_gf": to_avg(results["gf"]),
            "avg_ga": to_avg(results["ga"])
        }
    }

@app.get("/telemetry")
def get_telemetry():
    """Returns Enterprise Data Quality checks and ETL logs."""
    dq_report = repo.get_data_quality_report()
    etl_logs = repo.get_etl_logs()
    
    # We might have datetime objects or strings depending on sqlite returns, 
    # but the repository uses dict mapping, which FastAPI converts to JSON.
    return {
        "data_quality": dq_report if dq_report else [],
        "etl_logs": etl_logs if etl_logs else []
    }
