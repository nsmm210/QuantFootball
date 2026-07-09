<div align="center">
  <img src="logo.png" alt="QuantFootball Logo" width="140" />
  <h1>QuantFootball Analytics</h1>
  <p><b>Bayesian Match Prediction & Monte Carlo Tournament Simulation for the 2026 FIFA World Cup</b></p>

  <br />

  <div>
    <img src="https://img.shields.io/badge/Python-3.10%2B-3776AB?style=for-the-badge&logo=python&logoColor=white" alt="Python" />
    <img src="https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white" alt="FastAPI" />
    <img src="https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
    <img src="https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Vite_8-B73BFE?style=for-the-badge&logo=vite&logoColor=FFD62E" alt="Vite" />
    <img src="https://img.shields.io/badge/SQLite-07405E?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
    <img src="https://img.shields.io/badge/Tailwind_CSS_4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind" />
    <img src="https://img.shields.io/badge/License-MIT-green?style=for-the-badge" alt="License" />
  </div>
</div>

<br />

## 📖 About

**QuantFootball** is a full-stack data science platform that simulates, analyzes, and predicts the outcomes of the **2026 FIFA World Cup** knockout stage. Rather than relying on simple Elo comparisons or heuristic ratings, the engine implements a rigorous statistical framework grounded in the **Dixon-Coles bivariate Poisson model (1997)**, augmented with **Bayesian structural priors** and validated through **Monte Carlo simulation** (up to 100,000 tournament iterations).

The project demonstrates end-to-end data engineering: from raw historical match ingestion and Elo rating computation, through MLE-based parameter estimation with L2 regularization, to interactive probabilistic visualization — all wrapped in a premium React/TypeScript dashboard with bilingual support (EN/ES).

---

## ✨ Key Features

| Category | Feature |
|----------|---------|
| 🧠 **Statistical Engine** | Dixon-Coles bivariate Poisson model with τ low-scoring dependency correction |
| 📊 **Monte Carlo Simulation** | Up to 100k parallel tournament universe simulations with convergence tracking |
| 🏆 **Maximum Likelihood Path** | Deterministic bracket showing the single most probable tournament outcome |
| ⚽ **Match Analysis** | Full probabilistic decomposition: 1X2, xG, BTTS, Over/Under markets, Poisson PMFs |
| 🎯 **Scoreline Matrix** | Interactive 12×12 joint probability heatmap for exact scoreline prediction |
| 📈 **Performance Matrix** | xGF vs xGA scatter plot identifying attacking and defensive outliers |
| ⚙️ **Bayesian Priors** | Elo rating exponential scaling + FBref xG/possession structural dominance multipliers |
| 🛡️ **Resilient ETL** | Graceful degradation with synthetic statistical fallback if FBref scraping fails |
| 🎱 **Penalty Simulator** | Shot-by-shot penalty shootout with Elo-based psychological advantage & sudden death |
| 🔬 **Methodology Docs** | LaTeX-rendered (KaTeX) mathematical documentation embedded in the UI |
| 🌍 **Internationalization** | Full EN/ES language toggle across the entire platform |
| 🌗 **Theming** | Dark/Light mode with curated color palettes and glassmorphism design |
| 📡 **Telemetry & QA** | ETL pipeline logs, data quality audit reports, and model parameter visualization |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     React 19 + TypeScript                       │
│  ┌──────────┐ ┌──────────────┐ ┌───────────┐ ┌──────────────┐  │
│  │Tournament│ │Match Analysis│ │Methodology│ │Telemetry & QA│  │
│  │   ML     │ │   (1X2/xG)   │ │  (KaTeX)  │ │  (ETL Logs)  │  │
│  └────┬─────┘ └──────┬───────┘ └───────────┘ └──────┬───────┘  │
│       │              │                               │          │
│       └──────────────┼───────────────────────────────┘          │
│                      │  Vite Dev Proxy (/api → :8000)           │
└──────────────────────┼──────────────────────────────────────────┘
                       │
┌──────────────────────┼──────────────────────────────────────────┐
│                  FastAPI (Python 3.10+)                          │
│  ┌────────────────┐  ┌─────────────────────┐  ┌──────────────┐ │
│  │ /teams         │  │ /match/analyze       │  │ /simulate    │ │
│  │ /telemetry     │  │ /simulate/most_likely│  │ (Monte Carlo)│ │
│  └────────┬───────┘  └──────────┬──────────┘  └──────┬───────┘ │
│           │                     │                     │         │
│  ┌────────┴─────────────────────┴─────────────────────┴───────┐ │
│  │              ProbabilisticInference Engine                  │ │
│  │  Dixon-Coles MLE → Bayesian Priors → Joint Matrix → PMF   │ │
│  │  RealisticPenaltySimulator (Elo-weighted shootouts)        │ │
│  └────────────────────────┬───────────────────────────────────┘ │
└───────────────────────────┼─────────────────────────────────────┘
                            │
┌───────────────────────────┼─────────────────────────────────────┐
│                   SQLite (Star Schema)                           │
│  ┌─────────────┐ ┌──────────────┐ ┌───────────────────────────┐ │
│  │ dim_teams   │ │ fact_matches  │ │ model_team_parameters     │ │
│  │ dim_elo     │ │ (49,500+)    │ │ model_global_parameters   │ │
│  │ dim_fifa    │ │ fact_stats   │ │ meta_etl_log / meta_dq    │ │
│  └─────────────┘ └──────────────┘ └───────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔬 Mathematical Framework

### 1. Bivariate Poisson Distribution (Dixon-Coles, 1997)

Goals scored by teams $i$ (home) and $j$ (away) are modeled as dependent Poisson random variables:

```math
P(X=x, Y=y) = \tau_{\lambda,\mu}(x,y) \cdot \frac{\lambda^x e^{-\lambda}}{x!} \cdot \frac{\mu^y e^{-\mu}}{y!}
```

Where:
- $\lambda = \alpha_i \cdot \beta_j \cdot \gamma$ — Expected goals for team $i$ (attack $\alpha_i$ × opponent defense $\beta_j$ × home advantage $\gamma$)
- $\mu = \alpha_j \cdot \beta_i$ — Expected goals for team $j$

### 2. Low-Scoring Dependency Correction ($\tau$)

The $\tau$ function corrects the independence assumption for low-scoring outcomes ($x,y \in \{0,1\}$), injecting covariance via parameter $\rho$:

```math
\tau(x,y) = \begin{cases}
1 - \lambda\mu\rho & \text{if } x=0, y=0 \\
1 + \mu\rho & \text{if } x=0, y=1 \\
1 + \lambda\rho & \text{if } x=1, y=0 \\
1 - \rho & \text{if } x=1, y=1 \\
1 & \text{otherwise}
\end{cases}
```

### 3. Parameter Estimation

Parameters $(\alpha, \beta, \rho, \gamma)$ are estimated via **constrained Maximum Likelihood Estimation** using SLSQP, subject to identifiability constraint $\mathbb{E}[\alpha] = 1$ and L2 (Ridge) regularization:

```math
\hat{\theta}_{\text{MAP}} = \arg\max_\theta \left[ \sum_{k=1}^{K} w_k \cdot \log P(x_k, y_k \mid \theta) - \eta \sum_i (\alpha_i - 1)^2 - \eta \sum_j (\beta_j - 1)^2 \right]
```

Where $w_k = e^{-\xi \cdot \Delta t_k}$ applies exponential time-decay to older matches ($\xi = 0.0015$).

### 4. Bayesian Structural Priors

The base Dixon-Coles rates are augmented with two additional data sources:

- **Elo Prior**: $m_{\text{Elo}} = \exp\left(\kappa_{\text{Elo}} \cdot \frac{\Delta E}{400}\right)$, $\kappa_{\text{Elo}} = 0.15$
- **FBref xG Prior**: Convex ensemble of possession expectancy and xG generation vs goalkeeper resistance

### 5. Monte Carlo Aggregation

The tournament knockout bracket is simulated $N$ times ($N \leq 100{,}000$). As $N \to \infty$, the Law of Large Numbers guarantees convergence of empirical estimates to true probabilities. Draw resolution uses a **shot-by-shot penalty simulator** with Elo-based psychological advantage and sudden-death mechanics.

---

## 🛠️ Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | React 19, TypeScript, Vite 8 | SPA with component architecture |
| **Styling** | Tailwind CSS 4, Framer Motion | Glassmorphism design, micro-animations |
| **Charts** | Recharts | BarChart, ScatterChart, PieChart, AreaChart |
| **Math** | KaTeX | LaTeX rendering for methodology documentation |
| **Icons** | Lucide React | Consistent icon system |
| **Backend** | FastAPI, Uvicorn | High-performance async API |
| **ML/Stats** | NumPy, SciPy, Pandas | MLE optimization, Poisson distributions |
| **Database** | SQLite (WAL mode) | Star-schema with 14 tables |
| **Scraping** | soccerdata (FBref) | Advanced team metrics (xG, possession, saves) |

---

## 📂 Project Structure

```
MontecarloMundial/
├── api.py                          # FastAPI REST endpoints
├── main.py                         # ETL pipeline orchestrator
├── requirements.txt                # Python dependencies
├── fifa_world_cup_2026.db          # Pre-computed SQLite database (49,500+ matches)
├── logo.png                        # Brand logo
├── LICENSE                         # MIT License
│
├── src/
│   ├── config/
│   │   └── settings.py             # ModelConfig dataclass (hyperparameters)
│   ├── database/
│   │   ├── schema.py               # Star-schema DDL (14 tables, indexes, constraints)
│   │   ├── etl_pipeline.py         # 4-phase ETL: CSV → FIFA → FBref → Quality Audit
│   │   └── repository.py           # Data access layer (enriched team profiles)
│   ├── models/
│   │   ├── dixon_coles.py          # Dixon-Coles MLE with time-decay + L2 regularization
│   │   └── inference.py            # Probabilistic engine (joint matrix, PMFs, sampling)
│   └── simulation/
│       └── penalty_stochastic.py   # Knockout match simulator + penalty shootout engine
│
└── frontend/
    ├── index.html                  # Entry point (Google Fonts, KaTeX CSS)
    ├── package.json                # Node dependencies
    ├── vite.config.ts              # Vite + Tailwind + API proxy
    └── src/
        ├── main.tsx                # React DOM mount
        ├── App.tsx                 # Main application (tabs, charts, methodology)
        ├── index.css               # Design tokens (dark/light themes, color palette)
        └── components/
            └── MatchAnalysisView.tsx  # Match analysis visualization component
```

---

## 🚀 Installation & Setup

### Prerequisites
- **Python** 3.10+
- **Node.js** 18.0+
### 🐳 Zero-Config Run (Docker)

The fastest and most professional way to run the full stack (API + Frontend + Database) is using Docker.

```bash
# Clone the repository
git clone https://github.com/nsmm210/QuantFootball.git
cd QuantFootball

# Build and start the containers in detached mode
docker compose up -d --build
```
> 🌐 **App:** `http://localhost:80`
> 📝 **API Docs:** `http://localhost:8000/docs`

---

### 💻 Manual Local Setup

#### 1. Backend (FastAPI)

```bash
# Clone the repository
git clone https://github.com/nsmm210/QuantFootball.git
cd QuantFootball

# Create and activate virtual environment
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# (Optional) Re-run the ETL pipeline to refresh data
python main.py

# Start the API server
uvicorn api:app --reload --port 8000
```

> 📝 Swagger UI auto-generated at `http://localhost:8000/docs`

### 2. Frontend (React + Vite)

```bash
# In a new terminal
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

> 🌐 Application available at `http://localhost:5173`

---

## 🔌 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/teams` | All team profiles (α, β, Elo, FIFA rank, xG) |
| `POST` | `/match/analyze` | Full Bayesian match analysis (1X2, O/U, BTTS, PMFs, joint matrix) |
| `POST` | `/simulate` | Monte Carlo tournament simulation (N ≤ 100k iterations) |
| `POST` | `/simulate/most_likely_path` | Deterministic Maximum Likelihood bracket path |
| `GET` | `/telemetry` | ETL logs and data quality audit reports |

### Example: Analyze a Match

```bash
curl -X POST http://localhost:8000/match/analyze \
  -H "Content-Type: application/json" \
  -d '{"team_h": "Argentina", "team_a": "France", "neutral": true}'
```

---

## 📊 Database Schema

The SQLite database follows a **star-schema** design (v2.0.0):

| Category | Tables | Records |
|----------|--------|---------|
| **Dimensions** | `dim_teams`, `dim_fifa_rankings`, `dim_elo_ratings`, `dim_confederations` | 337 teams, 27 FIFA rankings, 336 Elo ratings |
| **Facts** | `fact_matches`, `fact_team_stats`, `fact_shooting_stats`, `fact_keeper_stats` | 49,500+ historical matches |
| **Model** | `model_team_parameters`, `model_global_parameters` | 278 team parameters (α, β) + global (ρ, γ) |
| **Metadata** | `meta_etl_log`, `meta_data_quality`, `meta_data_sources`, `meta_schema_version` | ETL audit trail |

---

## 🗂️ Key Design Decisions

| Decision | Rationale |
|----------|-----------|
| **Dixon-Coles over independent Poisson** | The τ correction handles empirical correlation in low-scoring matches (0-0, 1-1) that independent models miss |
| **SLSQP over gradient descent** | Supports both equality constraints (identifiability) and box bounds (parameter sanity) natively |
| **Exponential time-decay** | Recent matches matter more; $\xi = 0.0015$ gives ~60% weight to matches from 1 year ago |
| **Synthetic Advanced Stats Fallback** | If `soccerdata` (FBref) scraper fails, a Z-scored Elo normal-distribution generator ensures database completeness and consistent Bayesian priors without crashing the pipeline |
| **Elo-based penalty simulator** | Shot-by-shot simulation with psychological advantage factor based on team hierarchy, including sudden-death and mental fatigue modeling |
| **SQLite over PostgreSQL** | Zero-config deployment, single-file portability, WAL mode for concurrent reads — ideal for a self-contained portfolio project |
| **Vite proxy over CORS** | Clean `/api` routing in development without CORS headers in production builds |

---

## 📝 References

- Dixon, M. J., & Coles, S. G. (1997). *Modelling Association Football Scores and Inefficiencies in the Football Betting Market*. Journal of the Royal Statistical Society: Series C, 46(2), 265-280.
- Elo, A. E. (1978). *The Rating of Chessplayers, Past and Present*. Arco Publishing.
- FBref / Opta. (2024). *Advanced Football Statistics*. https://fbref.com

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">
  <p>Built by <b>Nicolas San Martin Monsalvo</b></p>
</div>
