import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Trophy, Activity, Search, RefreshCw, ChevronDown, BarChart2, Crosshair, BookOpen, GitBranch, Moon, Sun, AlertTriangle } from 'lucide-react';
import { 
  ResponsiveContainer, Tooltip as RechartsTooltip,
  XAxis, YAxis, CartesianGrid,
  BarChart, Bar, Legend, Label, ReferenceLine,
  ScatterChart, Scatter, ZAxis,
  PieChart, Pie, Cell
} from 'recharts';
import katex from 'katex';
import { MatchAnalysisView } from './components/MatchAnalysisView';

// Shared Recharts tooltip style to maintain visual consistency
const tooltipStyle = (isDark: boolean) => ({
  backgroundColor: isDark ? '#171F33' : '#ffffff',
  borderColor: isDark ? '#334155' : '#e2e8f0',
  borderRadius: '8px',
  color: isDark ? '#fff' : '#000',
  fontWeight: 'bold' as const
});

const InlineMath = ({ math }: { math: string }) => {
  return <span dangerouslySetInnerHTML={{ __html: katex.renderToString(math, { throwOnError: false }) }} />;
};
const BlockMath = ({ math }: { math: string }) => {
  return <div dangerouslySetInnerHTML={{ __html: katex.renderToString(math, { displayMode: true, throwOnError: false }) }} />;
};

const FLAG_MAP: Record<string, string> = {
  "Argentina": "ar", "France": "fr", "Spain": "es", "England": "gb-eng", "Brazil": "br", "Portugal": "pt",
  "Netherlands": "nl", "Germany": "de", "Italy": "it", "Uruguay": "uy", "Colombia": "co", "Croatia": "hr",
  "Morocco": "ma", "USA": "us", "Mexico": "mx", "Canada": "ca", "Switzerland": "ch", "Japan": "jp",
  "Senegal": "sn", "Iran": "ir", "Denmark": "dk", "South Korea": "kr", "Australia": "au", "Ecuador": "ec",
  "Ukraine": "ua", "Poland": "pl", "Serbia": "rs", "Peru": "pe", "Chile": "cl", "Sweden": "se", "Wales": "gb-wls",
  "Hungary": "hu", "Austria": "at", "Tunisia": "tn", "Algeria": "dz", "Egypt": "eg", "Nigeria": "ng",
  "Cameroon": "cm", "Mali": "ml", "Ivory Coast": "ci", "Saudi Arabia": "sa", "Qatar": "qa", "Iraq": "iq",
  "Panama": "pa", "Costa Rica": "cr", "Jamaica": "jm", "New Zealand": "nz", "Norway": "no", "Belgium": "be",
  "Turkey": "tr"
};

export const TeamFlag = ({ team, size = 16 }: { team: string, size?: number }) => {
  const code = FLAG_MAP[team];
  if (!code) return <div className="w-4 h-4 rounded-full bg-border-subtle" style={{width: size, height: size}} />;
  return <img src={`https://flagcdn.com/w40/${code}.png`} alt={team} className="rounded-sm object-cover" style={{width: size, height: size*0.75}} />;
};

const TeamSelect = ({ value, onChange, teams, label, readOnly, lang = 'en' }: { value: string, onChange: (v: string) => void, teams: any[], label?: string, readOnly?: boolean, lang?: string }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredTeams = teams.filter(t => t.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="relative flex-1" ref={wrapperRef}>
      {label && <label className="block text-xs font-bold text-text-muted uppercase tracking-widest mb-1">{label}</label>}
      <div 
        onClick={() => !readOnly && setOpen(!open)}
        className={`flex items-center justify-between bg-bg-base border border-border-subtle rounded-lg p-2 ${readOnly ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer hover:border-tertiary'} transition-colors shadow-sm`}
      >
        <div className="flex items-center gap-2 truncate">
          <TeamFlag team={value} />
          <span className="text-sm font-medium text-text-main">{value || (lang === 'en' ? 'Select team...' : 'Seleccione equipo...')}</span>
        </div>
        {!readOnly && <ChevronDown className="w-4 h-4 text-text-muted" />}
      </div>
      
      <AnimatePresence>
        {open && !readOnly && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            className="absolute z-50 w-full mt-2 bg-bg-panel border border-border-subtle rounded-lg shadow-2xl overflow-hidden"
          >
            <div className="p-2 border-b border-border-subtle">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-2 top-2 text-tertiary" />
                <input 
                  autoFocus
                  type="text" 
                  placeholder={lang === 'en' ? 'Search...' : 'Buscar...'}
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="w-full bg-bg-base border border-border-subtle rounded text-sm py-1.5 pl-8 pr-2 text-text-main focus:outline-none focus:border-primary"
                />
              </div>
            </div>
            <div className="max-h-48 overflow-y-auto">
              {filteredTeams.map(t => (
                <div 
                  key={t.name} 
                  onClick={() => { onChange(t.name); setOpen(false); setSearch(''); }}
                  className="px-3 py-2 text-sm text-text-main hover:bg-secondary/10 hover:text-secondary cursor-pointer transition-colors"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                       <TeamFlag team={t.name} />
                       <span className="font-medium">{t.name}</span>
                    </div>
                    <span className="text-xs text-text-muted font-mono">Elo: {Math.round(t.elo_rating)}</span>
                  </div>
                </div>
              ))}
              {filteredTeams.length === 0 && <div className="p-3 text-sm text-text-muted text-center">{lang === 'en' ? 'No teams found' : 'No se encontraron equipos'}</div>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'simulation' | 'analysis' | 'methodology' | 'telemetry'>('simulation');
  const [teams, setTeams] = useState<any[]>([]);
  const [telemetry, setTelemetry] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isDark, setIsDark] = useState(true);
  const [lang, setLang] = useState<'en' | 'es'>('en');
  
  useEffect(() => {
    if (isDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  }, [isDark]);

  const [simulating, setSimulating] = useState(false);
  const [simBracket, setSimBracket] = useState<any>(null);
  const [simResults, setSimResults] = useState<any>(null);

  const [selectedBracketMatch, setSelectedBracketMatch] = useState<any>(null);
  const [bracketMatchAnalysis, setBracketMatchAnalysis] = useState<any>(null);
  const [analyzingBracketMatch, setAnalyzingBracketMatch] = useState(false);

  const handleBracketMatchClick = async (match: any) => {
    if (!match) return;
    setSelectedBracketMatch(match);
    setAnalyzingBracketMatch(true);
    setBracketMatchAnalysis(null);
    try {
      const res = await fetch('/api/match/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ team_h: match.home, team_a: match.away, neutral: true })
      });
      const data = await res.json();
      setBracketMatchAnalysis(data);
    } catch (e) {
      console.error(e);
    } finally {
      setAnalyzingBracketMatch(false);
    }
  };
  
  const [bracket] = useState({
    qf_1_h: 'France', qf_1_a: 'Morocco',
    qf_2_h: 'Belgium', qf_2_a: 'Spain',
    qf_3_h: 'Switzerland', qf_3_a: 'Argentina',
    qf_4_h: 'England', qf_4_a: 'Norway'
  });
  const [iterations, setIterations] = useState(10000);

  const [analyzing, setAnalyzing] = useState(false);
  const [matchResults, setMatchResults] = useState<any>(null);
  const [matchH, setMatchH] = useState('Argentina');
  const [matchA, setMatchA] = useState('France');

  useEffect(() => {
    Promise.all([
      fetch('/api/teams').then(res => res.json()),
      fetch('/api/telemetry').then(res => res.json())
    ]).then(([teamsData, telemetryData]) => {
      setTeams(teamsData);
      setTelemetry(telemetryData);
      setLoading(false);
    });
  }, []);

  const runTournament = async () => {
    setSimulating(true);
    setSimBracket(null);
    setSimResults(null);
    try {
      const resSingle = fetch('/api/simulate/most_likely_path', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ iterations: 1, bracket })
      });
      
      const resMonteCarlo = fetch('/api/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ iterations, bracket })
      });

      const [singleData, mcData] = await Promise.all([
        (await resSingle).json(),
        (await resMonteCarlo).json()
      ]);
      
      setSimBracket(singleData.bracket);
      setSimResults(mcData);
    } catch (e) {
      console.error(e);
    } finally {
      setSimulating(false);
    }
  };

  const runMatchAnalysis = async () => {
    setAnalyzing(true);
    setMatchResults(null);
    try {
      const res = await fetch('/api/match/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ team_h: matchH, team_a: matchA, neutral: true })
      });
      const data = await res.json();
      setMatchResults(data);
    } catch (e) {
      console.error(e);
    } finally {
      setAnalyzing(false);
    }
  };


  const wcTeams = teams.filter(t => t.is_wc2026);

  const MatchNode = ({ match, title, onClick }: { match?: any, title?: string, onClick?: () => void }) => {
    if (!match) {
      return (
        <div className="w-56 bg-bg-panel/50 border border-border-subtle rounded-lg p-2 opacity-50 flex flex-col justify-center gap-2">
           <div className="h-6 bg-border-subtle/50 rounded"></div>
           <div className="h-[1px] w-full bg-border-subtle"></div>
           <div className="h-6 bg-border-subtle/50 rounded"></div>
        </div>
      );
    }
    
    const hAdv = (match.home_prob * 100).toFixed(1);
    const aAdv = (match.away_prob * 100).toFixed(1);
    
    return (
      <motion.div initial={{scale:0.9, opacity:0}} animate={{scale:1, opacity:1}} onClick={onClick} className={`w-56 bg-bg-panel border border-border-subtle rounded-lg p-2 shadow-lg relative overflow-hidden group hover:border-tertiary transition-colors ${onClick ? 'cursor-pointer hover:scale-105 z-10' : ''}`}>
        {match.is_pen && <div className="absolute top-0 right-0 bg-secondary text-[9px] font-bold px-1.5 py-0.5 rounded-bl text-white z-10">PEN {match.pen_score}</div>}
        {!match.is_pen && match.is_et && <div className="absolute top-0 right-0 bg-tertiary text-[9px] font-bold px-1.5 py-0.5 rounded-bl text-white z-10">A.E.T.</div>}
        
        {title && <div className="text-[10px] text-text-muted font-bold mb-1 text-center tracking-wider">{title}</div>}
        
        <div className={`flex justify-between items-center px-1 py-1 rounded relative ${match.winner === match.home ? 'bg-primary/10 font-bold' : 'opacity-70'}`}>
          <div className="flex items-center gap-2 relative z-10"><TeamFlag team={match.home} size={14}/> <span className="text-sm truncate w-20 text-text-main">{match.home}</span></div>
          <div className="flex items-center gap-2 relative z-10">
             <span className="text-[10px] font-medium text-text-muted">{hAdv}%</span>
             <span className={`font-mono text-sm ${match.winner === match.home ? 'text-primary' : 'text-text-main'}`}>{match.score.split('-')[0].trim()}</span>
          </div>
        </div>
        
        <div className="h-[1px] w-full bg-border-subtle my-0.5"></div>
        
        <div className={`flex justify-between items-center px-1 py-1 rounded relative ${match.winner === match.away ? 'bg-primary/10 font-bold' : 'opacity-70'}`}>
          <div className="flex items-center gap-2 relative z-10"><TeamFlag team={match.away} size={14}/> <span className="text-sm truncate w-20 text-text-main">{match.away}</span></div>
          <div className="flex items-center gap-2 relative z-10">
             <span className="text-[10px] font-medium text-text-muted">{aAdv}%</span>
             <span className={`font-mono text-sm ${match.winner === match.away ? 'text-primary' : 'text-text-main'}`}>{match.score.split('-')[1].trim()}</span>
          </div>
        </div>
      </motion.div>
    );
  };

  // Helper for Monte Carlo Charts
  const getProgressionData = () => {
    if (!simResults) return [];
    // Get top 8 teams by championship prob
    const topTeams = Object.entries(simResults.results.champion)
      .sort(([,a]:any, [,b]:any) => b - a)
      .slice(0, 8)
      .map(([team]) => team);
      
    return topTeams.map(t => {
      const win = simResults.results.champion[t] || 0;
      const final = (simResults.results.finalist[t] || 0) - win;
      const semi = (simResults.results.semifinalist[t] || 0) - (win + final);
      return { team: t, 'Win %': win, 'Final %': final, 'Semi %': semi };
    });
  };

  const getScatterData = () => {
    if (!simResults) return [];
    return Object.keys(simResults.results.avg_gf).map(t => ({
      name: t,
      gf: simResults.results.avg_gf[t],
      ga: simResults.results.avg_ga[t]
    }));
  };

  return (
    <div className="min-h-screen p-4 md:p-8 flex flex-col items-center">
      
      {/* Header */}
      <header className="w-full max-w-[1400px] flex flex-col xl:flex-row justify-between items-center mb-8 bg-bg-panel/80 backdrop-blur-xl border border-border-subtle rounded-2xl shadow-xl px-8 py-4">
        <div className="flex items-center justify-between w-full xl:w-auto">
          <div className="flex items-center gap-3">
            <div className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border border-primary/30 shadow-[0_0_15px_rgba(0,244,133,0.3)] bg-bg-base">
              <img src="/logo.png" alt="QuantFootball Logo" className="w-full h-full object-cover p-1" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-text-main">
                Quant <span className="text-transparent bg-clip-text bg-gradient-to-r from-tertiary via-secondary to-primary">Football</span>
              </h1>
              <p className="text-xs text-text-muted font-medium">{lang === 'en' ? 'by ' : 'por '}Nicolas San Martin Monsalvo</p>
            </div>
          </div>
          
          <div className="xl:hidden flex items-center gap-2 ml-4">
             <button 
                onClick={() => setLang(lang === 'en' ? 'es' : 'en')}
                className="p-1 px-2 rounded-md bg-bg-base border border-border-subtle text-xs font-bold text-text-muted hover:text-primary transition-colors"
             >
                {lang.toUpperCase()}
             </button>
             <button 
                onClick={() => setIsDark(!isDark)}
                className="p-2 rounded-full bg-bg-base border border-border-subtle text-text-muted hover:text-primary transition-colors"
             >
                {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
             </button>
          </div>
        </div>
        
        <div className="mt-4 xl:mt-0 flex items-center gap-4">
          <div className="flex flex-wrap justify-center bg-bg-base rounded-lg p-1 border border-border-subtle shadow-inner">
            <button 
              onClick={() => setActiveTab('simulation')}
              className={`px-4 py-2 rounded-md text-sm font-bold transition-all ${activeTab === 'simulation' ? 'bg-tertiary/20 text-tertiary shadow-md border border-tertiary/50' : 'hover:text-tertiary text-text-muted'}`}
            >
              {lang === 'en' ? 'Tournament ML' : 'Torneo ML'}
            </button>
            <button 
              onClick={() => setActiveTab('analysis')}
              className={`px-4 py-2 rounded-md text-sm font-bold transition-all ${activeTab === 'analysis' ? 'bg-secondary/20 text-secondary shadow-md border border-secondary/50' : 'hover:text-secondary text-text-muted'}`}
            >
              {lang === 'en' ? 'Match Analysis' : 'Análisis de Partido'}
            </button>
            <button 
              onClick={() => setActiveTab('methodology')}
              className={`px-4 py-2 rounded-md text-sm font-bold transition-all ${activeTab === 'methodology' ? 'bg-primary/20 text-primary shadow-md border border-primary/50' : 'hover:text-primary text-text-muted'}`}
            >
              {lang === 'en' ? 'Methodology' : 'Metodología'}
            </button>
            <button 
              onClick={() => setActiveTab('telemetry')}
              className={`px-4 py-2 rounded-md text-sm font-bold transition-all ${activeTab === 'telemetry' ? 'bg-amber-500/20 text-amber-400 shadow-md border border-amber-500/50' : 'hover:text-amber-400 text-text-muted'}`}
            >
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4" />
                {lang === 'en' ? 'Telemetry & QA' : 'Telemetría y QA'}
              </div>
            </button>
          </div>
          <div className="hidden xl:flex items-center gap-2">
             <button 
                onClick={() => setLang(lang === 'en' ? 'es' : 'en')}
                className="p-1 px-2 rounded-md bg-bg-base border border-border-subtle text-xs font-bold text-text-muted hover:text-primary transition-colors"
             >
                {lang.toUpperCase()}
             </button>
             <button 
                onClick={() => setIsDark(!isDark)}
                className="p-2 rounded-full bg-bg-base border border-border-subtle text-text-muted hover:text-primary transition-colors"
             >
                {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
             </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="w-full max-w-[1400px] flex-1 flex flex-col gap-8">
        
        {/* TOURNAMENT BRACKET TAB */}
        {activeTab === 'simulation' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 flex flex-col bg-bg-panel/80 backdrop-blur border border-border-subtle rounded-2xl p-8 relative overflow-hidden shadow-2xl">
             {isDark && (
               <>
                 <div className="absolute top-0 right-0 w-96 h-96 bg-secondary/5 blur-[120px] rounded-full pointer-events-none"></div>
                 <div className="absolute bottom-0 left-0 w-96 h-96 bg-tertiary/5 blur-[120px] rounded-full pointer-events-none"></div>
               </>
             )}

             <div className="flex flex-col xl:flex-row justify-between items-end mb-8 z-10 relative gap-6 border-b border-border-subtle pb-6">
               <div>
                 <h2 className="text-2xl font-black flex items-center gap-3 mb-2 text-text-main">
                   <GitBranch className="text-tertiary" /> 
                   {lang === 'en' ? 'Maximum Likelihood Path & MC Dash' : 'Ruta de Máxima Verosimilitud & Dashboard MC'}
                 </h2>
                 <p className="text-sm text-text-muted max-w-xl font-medium leading-relaxed">
                   {lang === 'en' ? 'The bracket illustrates the ' : 'El bracket dibuja la '}<strong>{lang === 'en' ? 'Absolute Deterministic Path' : 'Ruta Determinística Absoluta'}</strong>. {lang === 'en' ? 'The Monte Carlo engine (Below) simulates up to 100k parallel scenarios and extracts xGF vs xGA.' : 'El motor Monte Carlo (Debajo) simula hasta 100k escenarios paralelos y extrae xGF vs xGA.'}
                 </p>
               </div>
               
               <div className="flex flex-col items-end gap-3 w-full xl:w-auto">
                 <div className="w-full xl:w-72">
                    <label className="block text-xs font-bold text-text-muted uppercase tracking-widest mb-2 flex justify-between">
                      <span>{lang === 'en' ? 'MC Iterations' : 'Iteraciones MC'}</span>
                      <span className="text-primary">{iterations.toLocaleString()}</span>
                    </label>
                    <input 
                      type="range" min="1000" max="100000" step="1000" 
                      value={iterations} 
                      onChange={(e) => setIterations(parseInt(e.target.value))}
                      className="w-full accent-secondary bg-border-subtle h-2 rounded-lg appearance-none cursor-pointer"
                    />
                 </div>
                 <button 
                    onClick={runTournament}
                    disabled={simulating || loading}
                    className="w-full xl:w-auto px-6 py-3 bg-gradient-to-r from-tertiary to-secondary text-white rounded-xl font-bold tracking-wide hover:opacity-90 transition-opacity shadow-[0_0_20px_rgba(230,0,126,0.3)] disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {simulating ? <RefreshCw className="animate-spin w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
                    {lang === 'en' ? 'EXECUTE ANALYTICS' : 'EJECUTAR ANÁLISIS'}
                  </button>
               </div>
             </div>

             {/* Visual ML Bracket */}
             <div className="w-full overflow-x-auto pb-8 z-10 relative mb-8">
               <div className="min-w-[900px] flex justify-between items-stretch gap-8 mx-auto h-[500px] px-4 lg:px-0">
                  
                  {/* QF Column */}
                  <div className="flex flex-col justify-between h-full w-56">
                    <MatchNode match={simBracket?.qf[0]} title="QF 1" onClick={() => handleBracketMatchClick(simBracket?.qf[0])} />
                    <MatchNode match={simBracket?.qf[1]} title="QF 2" onClick={() => handleBracketMatchClick(simBracket?.qf[1])} />
                    <MatchNode match={simBracket?.qf[2]} title="QF 3" onClick={() => handleBracketMatchClick(simBracket?.qf[2])} />
                    <MatchNode match={simBracket?.qf[3]} title="QF 4" onClick={() => handleBracketMatchClick(simBracket?.qf[3])} />
                  </div>

                  {/* SF Column */}
                  <div className="flex flex-col justify-around h-full w-56">
                    <MatchNode match={simBracket?.sf[0]} title={lang === 'en' ? "Semi Final 1" : "Semifinal 1"} onClick={() => handleBracketMatchClick(simBracket?.sf[0])} />
                    <MatchNode match={simBracket?.sf[1]} title={lang === 'en' ? "Semi Final 2" : "Semifinal 2"} onClick={() => handleBracketMatchClick(simBracket?.sf[1])} />
                  </div>

                  {/* Final Column */}
                  <div className="flex flex-col justify-center h-full w-64 relative">
                     <div className="absolute -inset-4 bg-gradient-to-b from-tertiary/10 to-secondary/10 blur-xl rounded-full"></div>
                    <div className="relative">
                      <div className="text-center mb-4">
                        <Trophy className="w-10 h-10 text-yellow-400 mx-auto mb-2 drop-shadow-[0_0_10px_rgba(250,204,21,0.5)]" />
                        <h3 className="font-bold text-primary tracking-widest text-lg">{lang === 'en' ? 'WORLD CUP FINAL' : 'FINAL DEL MUNDIAL'}</h3>
                      </div>
                      <MatchNode match={simBracket?.final} onClick={() => handleBracketMatchClick(simBracket?.final)} />
                      {simBracket && (
                        <motion.div initial={{scale:0, opacity:0}} animate={{scale:1, opacity:1}} transition={{delay:0.5}} className="mt-8 text-center bg-bg-base border border-primary/50 rounded-xl p-4 shadow-[0_0_30px_rgba(0,244,133,0.2)]">
                           <div className="text-xs text-text-muted font-bold uppercase tracking-widest mb-2">{lang === 'en' ? 'Maximum Likelihood Winner' : 'Ganador por Máxima Verosimilitud'}</div>
                           <div className="flex items-center justify-center gap-3 text-2xl font-black text-text-main">
                              <TeamFlag team={simBracket.champion} size={32} />
                              {simBracket.champion.toUpperCase()}
                           </div>
                        </motion.div>
                      )}
                    </div>
                  </div>
               </div>
             </div>

             {/* Monte Carlo Stats Dash */}
             <div className="z-10 relative border-t border-border-subtle pt-8">
                {simulating && (
                  <div className="flex flex-col items-center justify-center gap-4 py-16">
                     <div className="relative w-16 h-16">
                        <div className="absolute inset-0 rounded-full border-t-2 border-tertiary animate-spin"></div>
                        <div className="absolute inset-1 rounded-full border-r-2 border-secondary animate-spin" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }}></div>
                        <div className="absolute inset-2 rounded-full border-b-2 border-primary animate-spin" style={{ animationDuration: '2s' }}></div>
                     </div>
                     <p className="text-tertiary animate-pulse font-bold tracking-widest uppercase text-xs text-center max-w-sm">
                       {lang === 'en' ? `Simulating ${iterations.toLocaleString()} universes...` : `Simulando ${iterations.toLocaleString()} universos...`} <br/> {lang === 'en' ? 'Wait for tensor convergence.' : 'Esperando convergencia tensorial.'}
                     </p>
                  </div>
                )}

                {simResults && !simulating && (
                  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex-1 space-y-8">
                    
                    <div className="flex justify-between items-center">
                      <h3 className="text-xl font-black flex items-center gap-3 text-text-main">
                         <Activity className="text-secondary" /> 
                         {lang === 'en' ? 'Monte Carlo Analytics Dash' : 'Panel Analítico Monte Carlo'}
                      </h3>
                      <span className="text-xs font-mono font-bold text-tertiary bg-tertiary/10 px-3 py-1 rounded-full border border-tertiary/30">
                        {lang === 'en' ? 'Converged in' : 'Convergencia en'} {simResults.duration_seconds}s
                      </span>
                    </div>

                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                      {/* Stacked Bar - Progression */}
                      <div className="bg-bg-base border border-border-subtle rounded-xl p-6 shadow-inner">
                         <h4 className="text-sm font-bold text-text-muted uppercase tracking-widest mb-6">{lang === 'en' ? 'Tournament Progression Probability (Top 8)' : 'Probabilidad de Progresión (Top 8)'}</h4>
                         <div className="h-64">
                           <ResponsiveContainer width="100%" height="100%">
                             <BarChart data={getProgressionData()} margin={{ top: 0, right: 0, left: -20, bottom: 0 }} layout="vertical">
                               <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#334155" : "#cbd5e1"} horizontal={false} />
                               <XAxis type="number" tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 11 }} />
                               <YAxis dataKey="team" type="category" tick={{ fill: isDark ? '#f1f5f9' : '#0f172a', fontSize: 11, fontWeight: 'bold' }} width={80} />
                               <RechartsTooltip 
                                 contentStyle={tooltipStyle(isDark)} 
                                 formatter={(val: any) => `${Number(val).toFixed(1)}%`}
                               />
                               <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                               <Bar dataKey="Win %" stackId="a" fill="#00F485" />
                               <Bar dataKey="Final %" stackId="a" fill="#E6007E" />
                               <Bar dataKey="Semi %" stackId="a" fill="#00A3E0" />
                             </BarChart>
                           </ResponsiveContainer>
                         </div>
                      </div>

                      {/* Scatter Plot - GF vs GA */}
                      <div className="bg-bg-base border border-border-subtle rounded-xl p-6 shadow-inner relative">
                         <h4 className="text-sm font-bold text-text-muted uppercase tracking-widest mb-2">{lang === 'en' ? 'Performance Matrix (xGF vs xGA)' : 'Matriz de Rendimiento (xGF vs xGA)'}</h4>
                         <p className="text-[10px] text-text-muted mb-4">{lang === 'en' ? 'Average Goals For / Against per match across ' : 'Promedio de Goles a Favor / En Contra por partido en '} {iterations.toLocaleString()} {lang === 'en' ? ' runs' : ' simulaciones'}</p>
                         
                         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full pointer-events-none opacity-5">
                            <Crosshair className="w-full h-full text-text-main" />
                         </div>
                         
                         {(() => {
                           const sData = getScatterData();
                           if (sData.length === 0) return null;
                           const topScorer = [...sData].sort((a, b) => b.gf - a.gf)[0];
                           const bestDef = [...sData].sort((a, b) => a.ga - b.ga)[0];
                           return (
                             <div className="grid grid-cols-2 gap-4 mb-4">
                               <div className="bg-bg-panel p-3 rounded-lg border border-border-subtle flex flex-col items-center justify-center text-center relative overflow-hidden group hover:border-primary transition-colors">
                                 <div className="absolute top-0 right-0 w-8 h-8 bg-primary/20 rounded-bl-full"></div>
                                 <div className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1">Most Lethal Attack</div>
                                 <div className="flex items-center gap-2 font-black text-lg text-primary"><TeamFlag team={topScorer.name} size={16}/> {topScorer.name}</div>
                                 <div className="text-xs font-mono text-text-main">{topScorer.gf.toFixed(2)} xGF/90</div>
                               </div>
                               <div className="bg-bg-panel p-3 rounded-lg border border-border-subtle flex flex-col items-center justify-center text-center relative overflow-hidden group hover:border-secondary transition-colors">
                                 <div className="absolute top-0 right-0 w-8 h-8 bg-secondary/20 rounded-bl-full"></div>
                                 <div className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1">Iron Defense</div>
                                 <div className="flex items-center gap-2 font-black text-lg text-secondary"><TeamFlag team={bestDef.name} size={16}/> {bestDef.name}</div>
                                 <div className="text-xs font-mono text-text-main">{bestDef.ga.toFixed(2)} xGA/90</div>
                               </div>
                             </div>
                           );
                         })()}

                         <div className="h-64">
                           <ResponsiveContainer width="100%" height="100%">
                             <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: -20 }}>
                               <CartesianGrid stroke={isDark ? "#334155" : "#cbd5e1"} />
                               <XAxis type="number" dataKey="gf" name="xGF" domain={['dataMin - 0.2', 'dataMax + 0.2']} tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 11 }} tickFormatter={(val) => val.toFixed(2)} label={{ value: lang === 'en' ? 'Goals For (xGF) ->' : 'Goles a Favor (xGF) ->', position: 'insideBottomRight', offset: -10, fill: '#00F485', fontSize: 10, fontWeight: 'bold' }} />
                               <YAxis type="number" dataKey="ga" name="xGA" domain={['dataMin - 0.2', 'dataMax + 0.2']} tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 11 }} tickFormatter={(val) => val.toFixed(2)} label={{ value: lang === 'en' ? 'Goals Against (xGA)' : 'Goles en Contra (xGA)', angle: -90, position: 'insideLeft', offset: 10, fill: '#E6007E', fontSize: 10, fontWeight: 'bold' }} reversed />
                               <ZAxis type="category" dataKey="name" name="Team" />
                               <RechartsTooltip 
                                  cursor={{ strokeDasharray: '3 3' }} 
                                  contentStyle={tooltipStyle(isDark)}
                                  formatter={(value: any, name: any) => [typeof value === 'number' ? Number(value).toFixed(2) : value, name === 'gf' ? 'xGF' : name === 'ga' ? 'xGA' : name]}
                                />
                               <Scatter name="Teams" data={getScatterData()} fill="#00A3E0">
                               </Scatter>
                             </ScatterChart>
                           </ResponsiveContainer>
                         </div>
                      </div>
                      
                      {/* Champion Probability Distribution */}
                      <div className="bg-bg-base border border-border-subtle rounded-xl p-6 shadow-inner xl:col-span-2">
                        <h4 className="text-sm font-bold text-text-muted uppercase tracking-widest mb-6">{lang === 'en' ? 'Champion Probability Distribution' : 'Distribución Probabilística de Campeón'}</h4>
                        <div className="h-[400px]">
                           <ResponsiveContainer width="100%" height="100%">
                             <PieChart>
                               <Pie 
                                 data={Object.entries(simResults.results.champion).filter(([, p]: any) => p > 0.5).sort((a: any, b: any) => b[1] - a[1]).map(([name, value]) => ({ name, value }))} 
                                 dataKey="value" nameKey="name" 
                                 cx="50%" cy="50%" innerRadius={100} outerRadius={140} paddingAngle={2}
                                 label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(1)}%`}
                                 labelLine={{ stroke: isDark ? '#475569' : '#cbd5e1' }}
                               >
                                 {Object.entries(simResults.results.champion).filter(([, p]: any) => p > 0.5).map((_, index) => {
                                    const colors = ['#00F485', '#00A3E0', '#E6007E', '#f59e0b', '#8b5cf6', '#ec4899', '#0ea5e9'];
                                    return <Cell key={index} fill={colors[index % colors.length]} stroke="rgba(0,0,0,0.1)" />;
                                 })}
                               </Pie>
                               <RechartsTooltip 
                                   contentStyle={tooltipStyle(isDark)}
                                  formatter={(value: any) => `${Number(value).toFixed(2)}%`}
                               />
                             </PieChart>
                           </ResponsiveContainer>
                        </div>
                      </div>

                    </div>

                  </motion.div>
                )}
             </div>

          </motion.div>
        )}

        {/* MATCH SIMULATOR TAB */}
        {activeTab === 'analysis' && (
           <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4 flex flex-col gap-6">
              <div className="bg-bg-panel/80 backdrop-blur border border-border-subtle rounded-2xl p-6 shadow-xl relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-2 h-full bg-gradient-to-b from-secondary to-tertiary"></div>
                 <div className="flex items-center gap-2 mb-6">
                  <Search className="w-5 h-5 text-secondary" />
                  <h2 className="text-lg font-black text-text-main">{lang === 'en' ? 'Isolated Match Tensor' : 'Tensor de Partido Aislado'}</h2>
                </div>
                
                <div className="flex flex-col gap-4">
                  <TeamSelect label="Home Team" value={matchH} onChange={setMatchH} teams={wcTeams} />
                  <div className="text-center font-black text-text-muted text-xl italic">VS</div>
                  <TeamSelect label="Away Team" value={matchA} onChange={setMatchA} teams={wcTeams} />
                </div>

                <button 
                  onClick={runMatchAnalysis}
                  disabled={analyzing || loading || !matchH || !matchA}
                  className="mt-8 w-full px-6 py-3 bg-bg-panel border-2 border-secondary text-secondary rounded-xl font-bold tracking-wide hover:bg-secondary hover:text-white transition-all shadow-[0_0_15px_rgba(230,0,126,0.2)] flex justify-center items-center gap-2 disabled:opacity-50"
                >
                  {analyzing ? <RefreshCw className="animate-spin w-5 h-5" /> : <BarChart2 className="w-5 h-5" />}
                  {analyzing ? (lang === 'en' ? 'Computing Tensor...' : 'Calculando Tensor...') : (lang === 'en' ? 'Analyze Matchup' : 'Analizar Enfrentamiento')}
                </button>
              </div>

              {matchResults && (
                <div className="bg-bg-panel/80 backdrop-blur border border-border-subtle rounded-2xl p-6 shadow-xl">
                  <h3 className="text-sm font-bold text-text-main uppercase tracking-widest mb-4 border-b border-border-subtle pb-2">{lang === 'en' ? 'Most Likely Scores' : 'Resultados Más Probables'}</h3>
                  <div className="space-y-3">
                    {matchResults.most_likely_scores.slice(0, 5).map((score: any, i: number) => (
                      <div key={i} className="flex justify-between items-center bg-bg-base p-3 rounded-lg border border-border-subtle">
                        <span className="font-mono text-xl font-black text-text-main tracking-widest">{score.home} - {score.away}</span>
                        <span className="text-tertiary font-bold text-lg">{(score.prob * 100).toFixed(1)}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-8 flex flex-col gap-6">
              <AnimatePresence mode="wait">
                <motion.div 
                  key="analysis_view"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-bg-panel/80 backdrop-blur border border-border-subtle rounded-2xl p-8 min-h-[600px] flex flex-col relative overflow-hidden shadow-2xl"
                >
                  <h2 className="text-2xl font-black text-text-main flex items-center gap-3 mb-8">
                    <Crosshair className="text-secondary" /> 
                    {lang === 'en' ? 'Probabilistic Match Overview' : 'Resumen Probabilístico del Partido'}
                  </h2>

                  {!matchResults && (
                     <div className="flex-1 flex flex-col items-center justify-center text-text-muted gap-4">
                        <Activity className="w-16 h-16 opacity-20" />
                        <p className="font-medium">{lang === 'en' ? 'Select two WC2026 teams and run the statistical analysis engine.' : 'Seleccione dos equipos del WC2026 y ejecute el motor de análisis estadístico.'}</p>
                     </div>
                  )}

                  {matchResults && (
                    <MatchAnalysisView matchResults={matchResults} matchH={matchH} matchA={matchA} lang={lang} isDark={isDark} />
)}
                </motion.div>
              </AnimatePresence>
            </div>
           </div>
        )}

        {/* METHODOLOGY TAB */}
        {activeTab === 'methodology' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="bg-bg-panel/90 backdrop-blur border border-border-subtle rounded-2xl p-10 max-w-5xl mx-auto shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-full h-1.5 bg-gradient-to-r from-primary via-tertiary to-secondary"></div>
            
            <h2 className="text-4xl font-black text-text-main mb-8 flex items-center gap-4 border-b border-border-subtle pb-6">
              <BookOpen className="text-primary w-10 h-10" />
              {lang === 'en' ? 'Technical Specification & Mathematical Framework' : 'Especificación Técnica y Marco Matemático'}
            </h2>
            
            <div className="space-y-10 text-text-main leading-relaxed text-[15px] font-serif">
              
              <div className="prose prose-invert max-w-none">
                 <h3 className="text-xl font-bold text-text-main mb-2 font-sans tracking-wide">Abstract</h3>
                 <p className="text-text-muted italic border-l-4 border-border-subtle pl-4 mb-8">
                   {lang === 'en' 
                     ? 'This document outlines the theoretical foundation of the QuantFootball Analytics Engine. The predictive architecture eschews heuristic evaluations in favor of a rigorous stochastic framework, utilizing a modified bivariate Poisson distribution (Dixon & Coles, 1997) with parameters estimated via constrained Maximum Likelihood Estimation (SLSQP), augmented by Bayesian structural priors derived from Elo ratings and FBref expected goals data to model goal generation processes in international football.'
                     : 'Este documento describe el fundamento teórico del Motor de Análisis QuantFootball. La arquitectura predictiva rechaza las evaluaciones heurísticas en favor de un marco estocástico riguroso, utilizando una distribución bivariada de Poisson modificada (Dixon & Coles, 1997) con parámetros estimados mediante Estimación de Máxima Verosimilitud con restricciones (SLSQP), aumentada por priors estructurales bayesianos derivados de ratings Elo y datos de expected goals de FBref para modelar los procesos de generación de goles.'}
                 </p>
              </div>

              <div className="bg-bg-base p-8 rounded-xl border border-border-subtle shadow-sm">
                <h3 className="text-tertiary font-black text-xl mb-4 font-sans uppercase tracking-widest">
                  {lang === 'en' ? '1. The Bivariate Poisson Distribution Model' : '1. Modelo de Distribución Bivariada de Poisson'}
                </h3>
                <p className="mb-4">
                  {lang === 'en' 
                    ? 'The core engine operates on the assumption that goals scored by competing teams—denoted as random variables '
                    : 'El motor central opera bajo el supuesto de que los goles marcados por los equipos—denotados como variables aleatorias '}
                  <InlineMath math={String.raw`X`} /> {lang === 'en' ? '(Home) and' : '(Local) y'} <InlineMath math={String.raw`Y`} /> {lang === 'en' ? '(Away)—follow mutually dependent Poisson distributions. The joint probability mass function is formalized as:' : '(Visitante)—siguen distribuciones de Poisson mutuamente dependientes. La función de masa de probabilidad conjunta se formaliza como:'}
                </p>
                
                <div className="bg-bg-panel py-6 px-6 rounded-lg mb-6 text-lg font-bold shadow-inner border border-border-subtle block w-full overflow-x-auto text-center text-text-main">
                  <BlockMath math={String.raw`P(X=x, Y=y) = \tau_{\lambda, \mu}(x,y) \cdot \frac{\lambda^x e^{-\lambda}}{x!} \cdot \frac{\mu^y e^{-\mu}}{y!}`} />
                </div>
                
                <p className="mb-4">
                  {lang === 'en' 
                    ? 'Where the expected goal rates '
                    : 'Donde las tasas de goles esperados '}
                  (<InlineMath math={String.raw`\lambda, \mu`} />) {lang === 'en' ? 'are dynamically parameterized by the latent offensive ' : 'están parametrizadas dinámicamente por las capacidades latentes ofensivas '}
                  (<InlineMath math={String.raw`\alpha`} />) {lang === 'en' ? 'and defensive ' : 'y defensivas '}
                  (<InlineMath math={String.raw`\beta`} />) {lang === 'en' ? 'capabilities of the respective teams, alongside a home-field advantage scalar ' : 'de los respectivos equipos, junto con un escalar de ventaja de campo '}
                  (<InlineMath math={String.raw`\gamma`} />):
                </p>
                
                <ul className="list-disc pl-8 space-y-2 text-text-muted mb-6 font-sans">
                  <li><InlineMath math={String.raw`\lambda = \alpha_i \cdot \beta_j \cdot \gamma`} /></li>
                  <li><InlineMath math={String.raw`\mu = \alpha_j \cdot \beta_i`} /></li>
                </ul>

                <div className="bg-tertiary/10 p-5 rounded-lg border border-tertiary/30 text-text-main">
                  <h4 className="font-bold font-sans text-tertiary mb-2">
                    {lang === 'en' ? '1.1 The Dixon-Coles Dependence Correction (' : '1.1 Corrección de Dependencia de Dixon-Coles ('}<InlineMath math={String.raw`\tau`} />)
                  </h4>
                  <p className="text-sm">
                    {lang === 'en' 
                      ? 'Standard Poisson models assume absolute independence (i.e. '
                      : 'Los modelos estándar de Poisson asumen independencia absoluta (es decir, '}
                    <InlineMath math={String.raw`\frac{\partial^2 P}{\partial x \partial y} = 0`} />
                    {lang === 'en' 
                      ? '), which empirically fails in low-scoring zero-sum games. The '
                      : '), lo cual falla empíricamente en juegos de suma cero de bajo puntaje. La función '}
                    <InlineMath math={String.raw`\tau`} /> {lang === 'en' ? 'function injects covariance along the matrix diagonal ' : 'inyecta covarianza a lo largo de la diagonal de la matriz '}
                    (<InlineMath math={String.raw`x,y \in \{0,1\}`} />) {lang === 'en' ? 'by inflating probability density for draws while exponentially penalizing divergence:' : 'inflando la densidad de probabilidad para los empates mientras penaliza exponencialmente la divergencia:'}
                  </p>
                  <div className="text-center mt-3 mb-2 block w-full overflow-x-auto">
                     <BlockMath math={String.raw`\tau_{\lambda, \mu}(x,y) = \left\{ \begin{array}{ll} 1 - \lambda \mu \rho & \text{if } x=0, y=0 \\ 1 + \mu \rho & \text{if } x=0, y=1 \\ 1 + \lambda \rho & \text{if } x=1, y=0 \\ 1 - \rho & \text{if } x=1, y=1 \\ 1 & \text{otherwise} \end{array} \right.`} />
                  </div>
                </div>
              </div>

              <div className="bg-bg-base p-8 rounded-xl border border-border-subtle shadow-sm">
                <h3 className="text-secondary font-black text-xl mb-4 font-sans uppercase tracking-widest">
                  {lang === 'en' ? '2. Bayesian Prior Injection & Parameter Estimation' : '2. Inyección de Priors Bayesianos y Estimación de Parámetros'}
                </h3>
                <p className="mb-4">
                  {lang === 'en'
                    ? 'Maximum Likelihood Estimation (MLE) over historical datasets optimizes the log-likelihood function '
                    : 'La Estimación de Máxima Verosimilitud (MLE) sobre conjuntos de datos históricos optimiza la función de log-verosimilitud '}
                  <InlineMath math={String.raw`\mathcal{L}(\alpha, \beta, \rho, \gamma)`} />. 
                  {lang === 'en'
                    ? ' Optimization is performed via Sequential Least Squares Programming (SLSQP) subject to the identifiability constraint E[α] = 1. To prevent overfitting, L2 (Ridge) regularization penalizes parameter drift from unity, forming a pseudo-Bayesian Maximum A Posteriori (MAP) estimate:'
                    : ' La optimización se realiza mediante Programación Secuencial de Mínimos Cuadrados (SLSQP) sujeta a la restricción de identificabilidad E[α] = 1. Para evitar el sobreajuste, la regularización L2 (Ridge) penaliza la desviación de los parámetros de la unidad, formando una estimación pseudo-bayesiana de Máximo A Posteriori (MAP):'}
                </p>
                <div className="text-center text-text-main my-4 block w-full overflow-x-auto">
                  <BlockMath math={String.raw`\hat{\theta}_{\text{MAP}} = \arg\max_{\theta} \left[ \sum_{k=1}^{K} \log P(x_k, y_k \mid \theta) + \log P(\theta \mid \text{Elo}, \text{xG}) \right]`} />
                </div>
                
                <div className="space-y-6">
                  <div className="border-l-2 border-secondary pl-4">
                     <h4 className="font-bold text-text-main mb-2 font-sans">
                       {lang === 'en' ? '2.1 Non-linear Momentum Scaling (Elo Ratings)' : '2.1 Escalamiento de Momentum No Lineal (Ratings Elo)'}
                     </h4>
                     <p className="text-sm text-text-muted mb-2">
                       {lang === 'en'
                         ? 'We compute the Elo rating differential '
                         : 'Calculamos el diferencial de rating Elo '}
                       (<InlineMath math={String.raw`\Delta E = E_i - E_j`} />). 
                       {lang === 'en'
                         ? ' An exponential multiplier is applied to the base expected goal rate, mapping the log-odds differential into a scaling factor that captures short-term momentum:'
                         : ' Un multiplicador exponencial se aplica a la tasa de goles esperados base, mapeando el diferencial de log-odds en un factor de escala que captura el momentum a corto plazo:'}
                     </p>
                     <div className="text-center text-text-main block w-full overflow-x-auto">
                        <InlineMath math={String.raw`m_{\text{Elo}} = \exp\left( \kappa_{\text{Elo}} \cdot \frac{\Delta E}{400} \right), \quad \kappa_{\text{Elo}} = 0.15`} />
                     </div>
                  </div>
                  <div className="border-l-2 border-secondary pl-4">
                     <h4 className="font-bold text-text-main mb-2 font-sans">
                       {lang === 'en' ? '2.2 Structural Dominance via Expected Goals (xG)' : '2.2 Dominancia Estructural mediante Expected Goals (xG)'}
                     </h4>
                     <p className="text-sm text-text-muted">
                       {lang === 'en'
                         ? 'A secondary smoothing tensor is applied using underlying Net Expected Goals (xG) metrics extracted from Opta/FBref. This penalizes teams that overperform their xG due to variance (e.g., unsustainable conversion rates) while rewarding structural dominance (high xG generation and suppression) by regularizing the '
                         : 'Se aplica un tensor de suavizado secundario utilizando métricas subyacentes de Net Expected Goals (xG) extraídas de Opta/FBref. Esto penaliza a los equipos que superan su xG debido a la varianza (ej. tasas de conversión insostenibles) mientras recompensa la dominancia estructural (alta generación y supresión de xG) regularizando el gradiente '}
                       <InlineMath math={String.raw`\nabla \alpha`} /> {lang === 'en' ? 'gradient' : ''}.
                     </p>
                  </div>
                </div>
              </div>
              
              <div className="bg-bg-base p-8 rounded-xl border border-border-subtle shadow-sm">
                <h3 className="text-primary font-black text-xl mb-4 font-sans uppercase tracking-widest">
                  {lang === 'en' ? '3. Stochastic Monte Carlo Aggregation Framework' : '3. Marco de Agregación Estocástica de Monte Carlo'}
                </h3>
                <p className="mb-4">
                  {lang === 'en'
                    ? 'The deterministic bracket visualization represents the '
                    : 'La visualización determinística del cuadro representa la '}
                  <strong>{lang === 'en' ? 'Maximum Likelihood Path' : 'Ruta de Máxima Verosimilitud'}</strong>—
                  {lang === 'en'
                    ? 'the exact set of outcomes derived by computing the full '
                    : 'el conjunto exacto de resultados derivados al calcular la matriz completa '}
                  <InlineMath math={String.raw`\mathbb{R}^{12 \times 12}`} /> 
                  {lang === 'en'
                    ? ' bivariate matrix at each node and selecting the threshold state '
                    : ' bivariada en cada nodo y seleccionando el estado umbral '}
                  <InlineMath math={String.raw`P(\text{Advancement}) > 0.5`} />.
                </p>
                
                <p className="mb-4">
                  {lang === 'en'
                    ? 'Conversely, the Monte Carlo Dashboard simulates the deep stochastic volatility of the tournament topology by evaluating the joint probability distribution '
                    : 'Por el contrario, el Dashboard de Monte Carlo simula la profunda volatilidad estocástica de la topología del torneo evaluando la distribución de probabilidad conjunta '}
                  <InlineMath math={String.raw`N`} /> {lang === 'en' ? 'times (' : 'veces ('}<InlineMath math={String.raw`N \le 100,000`} />).
                </p>
                
                <div className="bg-primary/10 p-5 rounded-lg border border-primary/30 text-text-main text-sm">
                  <p>
                    {lang === 'en' ? 'As ' : 'A medida que '} <InlineMath math={String.raw`N \to \infty`} />, 
                    {lang === 'en' 
                      ? ' the Law of Large Numbers dictates that the empirical variance converges to zero '
                      : ' la Ley de los Grandes Números dicta que la varianza empírica converge a cero '}
                    (<InlineMath math={String.raw`\lim_{N \to \infty} \text{Var}(\bar{X}_N) = 0`} />),
                    {lang === 'en'
                      ? ' allowing the engine to extract hyper-accurate deterministic aggregates such as Expected Goals For ('
                      : ' permitiendo al motor extraer agregados determinísticos hiper-precisos como Expected Goals For ('}
                    <InlineMath math={String.raw`\mathbb{E}[X]`} />) 
                    {lang === 'en' ? ' and Expected Goals Against (' : ' y Expected Goals Against ('}
                    <InlineMath math={String.raw`\mathbb{E}[Y]`} />)
                    {lang === 'en'
                      ? ' per match, thereby mapping the structural performance quadrant of every participating nation.'
                      : ' por partido, mapeando así el cuadrante de rendimiento estructural de cada nación participante.'}
                  </p>
                </div>
              </div>

            </div>
          </motion.div>
        )}

        {activeTab === 'telemetry' && (
          <motion.div initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} className="space-y-6">
            
            {/* Force Map (ScatterChart) */}
            <div className="bg-bg-panel p-6 rounded-2xl shadow-xl border border-border-subtle">
              <div className="flex items-center gap-2 mb-6">
                <Crosshair className="text-blue-500 w-6 h-6" />
                <h2 className="text-xl font-black text-text-main">
                  {lang === 'en' ? 'Model Parameters (Alpha vs Beta)' : 'Parámetros del Modelo (Alfa vs Beta)'}
                </h2>
              </div>
              <p className="text-sm text-text-muted mb-6">
                {lang === 'en' 
                  ? 'This scatter plot visualizes the inferred Dixon-Coles parameters for each team. Higher Alpha means stronger attack. Lower Beta means stronger defense (less goals conceded). Elite teams are in the bottom-right quadrant.' 
                  : 'Este gráfico de dispersión visualiza los parámetros Dixon-Coles inferidos para cada equipo. Mayor Alfa = mejor ataque. Menor Beta = mejor defensa (menos goles concedidos). Los equipos de élite están en el cuadrante inferior derecho.'}
              </p>
              
              <div className="h-96 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)'} />
                    <XAxis type="number" dataKey="alpha_attack" name="Alpha" domain={['dataMin - 0.2', 'dataMax + 0.2']} stroke={isDark ? '#94a3b8' : '#64748b'} tickFormatter={(val) => val.toFixed(2)}>
                      <Label value={lang === 'en' ? 'Alpha (Attack)' : 'Alfa (Ataque)'} offset={-15} position="insideBottom" fill={isDark ? '#94a3b8' : '#64748b'} />
                    </XAxis>
                    <YAxis type="number" dataKey="beta_defense" name="Beta" reversed domain={['dataMin - 0.2', 'dataMax + 0.2']} stroke={isDark ? '#94a3b8' : '#64748b'} tickFormatter={(val) => val.toFixed(2)}>
                       <Label value={lang === 'en' ? 'Beta (Defense)' : 'Beta (Defensa)'} angle={-90} position="insideLeft" fill={isDark ? '#94a3b8' : '#64748b'} style={{ textAnchor: 'middle' }} />
                    </YAxis>
                    <ZAxis type="category" dataKey="name" name="Team" />
                    <RechartsTooltip 
                      cursor={{ strokeDasharray: '3 3' }} 
                      contentStyle={tooltipStyle(isDark)}
                      formatter={(val: any, name: any) => [typeof val === 'number' ? val.toFixed(3) : val, name]}
                    />
                    <Scatter 
                      name="Teams" 
                      data={teams.filter(t => t.is_wc2026)} 
                      fill="#3b82f6" 
                      shape="circle"
                    />
                    <ReferenceLine x={teams.length ? teams.reduce((a, b) => a + b.alpha_attack, 0)/teams.length : 1} stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'} strokeDasharray="3 3" />
                    <ReferenceLine y={teams.length ? teams.reduce((a, b) => a + b.beta_defense, 0)/teams.length : 1} stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'} strokeDasharray="3 3" />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* ETL Logs & Data Quality */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-bg-panel p-6 rounded-2xl shadow-xl border border-border-subtle">
                <div className="flex items-center gap-2 mb-6">
                  <RefreshCw className="text-primary w-6 h-6" />
                  <h2 className="text-xl font-black text-text-main">
                    {lang === 'en' ? 'ETL Pipeline Runs' : 'Historial de Ingestas ETL'}
                  </h2>
                </div>
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-left text-sm text-text-muted">
                    <thead className="border-b border-border-subtle text-text-main uppercase text-xs sticky top-0 bg-bg-panel">
                      <tr>
                        <th className="py-3 px-2">{lang === 'en' ? 'Pipeline' : 'Proceso'}</th>
                        <th className="py-3 px-2">{lang === 'en' ? 'Status' : 'Estado'}</th>
                        <th className="py-3 px-2">{lang === 'en' ? 'Duration' : 'Duración'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {telemetry?.etl_logs?.map((log: any, i: number) => (
                        <tr key={i} className="border-b border-border-subtle/50 hover:bg-white/5 transition-colors">
                          <td className="py-3 px-2">{log.pipeline_name} <br/><span className="text-xs opacity-70">{log.stage}</span></td>
                          <td className="py-3 px-2">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${log.status === 'completed' ? 'bg-primary/20 text-primary' : 'bg-red-500/20 text-red-500'}`}>
                              {log.status.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-3 px-2 font-mono">{log.duration_seconds?.toFixed(1)}s</td>
                        </tr>
                      ))}
                      {(!telemetry?.etl_logs || telemetry.etl_logs.length === 0) && (
                        <tr><td colSpan={3} className="py-4 text-center">{lang === 'en' ? 'No logs available' : 'No hay registros disponibles'}</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-bg-panel p-6 rounded-2xl shadow-xl border border-border-subtle">
                <div className="flex items-center gap-2 mb-6">
                  <Activity className="text-secondary w-6 h-6" />
                  <h2 className="text-xl font-black text-text-main">
                    {lang === 'en' ? 'Data Quality QA' : 'Registro de Calidad de Datos (QA)'}
                  </h2>
                </div>
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-left text-sm text-text-muted">
                    <thead className="border-b border-border-subtle text-text-main uppercase text-xs sticky top-0 bg-bg-panel">
                      <tr>
                        <th className="py-3 px-2">{lang === 'en' ? 'Table' : 'Tabla'}</th>
                        <th className="py-3 px-2">{lang === 'en' ? 'Check' : 'Comprobación'}</th>
                        <th className="py-3 px-2">{lang === 'en' ? 'Result' : 'Resultado'}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {telemetry?.data_quality?.map((dq: any, i: number) => (
                        <tr key={i} className="border-b border-border-subtle/50 hover:bg-white/5 transition-colors">
                          <td className="py-3 px-2">{dq.table_name}</td>
                          <td className="py-3 px-2 truncate max-w-[150px]" title={dq.details}>{dq.check_name}</td>
                          <td className="py-3 px-2">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${dq.check_result === 'pass' ? 'bg-primary/20 text-primary' : dq.check_result === 'warning' ? 'bg-yellow-500/20 text-yellow-500' : 'bg-red-500/20 text-red-500'}`}>
                              {dq.check_result.toUpperCase()}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {(!telemetry?.data_quality || telemetry.data_quality.length === 0) && (
                        <tr><td colSpan={3} className="py-4 text-center">{lang === 'en' ? 'No DQ logs available' : 'No hay registros QA disponibles'}</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            
          </motion.div>
        )}
      </main>

      {/* Bracket Match Analysis Modal */}
      <AnimatePresence>
        {selectedBracketMatch && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto"
            onClick={() => setSelectedBracketMatch(null)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0, y: 20 }}
              className="bg-bg-panel border border-border-subtle rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto shadow-2xl relative p-8"
              onClick={e => e.stopPropagation()}
            >
              <button onClick={() => setSelectedBracketMatch(null)} className="absolute top-6 right-6 p-2 bg-bg-base rounded-full border border-border-subtle text-text-muted hover:text-text-main transition-colors shadow-sm">
                 ✕
              </button>
              <h2 className="text-2xl font-black text-text-main flex items-center gap-3 mb-6">
                <Crosshair className="text-secondary" /> 
                {lang === 'en' ? 'Bracket Match Analysis' : 'Análisis de Partido del Cuadro'}
              </h2>
              
              <div className="flex items-center gap-6 mb-8 bg-bg-base/50 p-4 rounded-xl border border-border-subtle">
                 <div className="flex items-center gap-3 font-black text-2xl text-text-main"><TeamFlag team={selectedBracketMatch.home} size={32}/> {selectedBracketMatch.home}</div>
                 <div className="text-text-muted font-black text-xl italic">VS</div>
                 <div className="flex items-center gap-3 font-black text-2xl text-text-main"><TeamFlag team={selectedBracketMatch.away} size={32}/> {selectedBracketMatch.away}</div>
              </div>

              {analyzingBracketMatch && (
                <div className="flex flex-col items-center justify-center py-24 gap-4">
                   <RefreshCw className="w-10 h-10 animate-spin text-tertiary" />
                   <p className="text-sm font-bold text-text-muted animate-pulse">{lang === 'en' ? 'Computing Tensor...' : 'Calculando Tensor...'}</p>
                </div>
              )}

              {!analyzingBracketMatch && bracketMatchAnalysis && (
                 <MatchAnalysisView 
                    matchResults={bracketMatchAnalysis} 
                    matchH={selectedBracketMatch.home} 
                    matchA={selectedBracketMatch.away} 
                    lang={lang} 
                    isDark={isDark} 
                 />
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
