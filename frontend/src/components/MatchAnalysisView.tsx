
import { 
  ResponsiveContainer, Tooltip as RechartsTooltip,
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
  Legend
} from 'recharts';
import { TeamFlag } from '../App';

const tooltipStyle = (isDark: boolean) => ({
  backgroundColor: isDark ? '#171F33' : '#ffffff',
  borderColor: isDark ? '#334155' : '#e2e8f0',
  borderRadius: '8px',
  color: isDark ? '#fff' : '#000',
  fontWeight: 'bold' as const
});

export const MatchAnalysisView = ({ matchResults, matchH, matchA, lang, isDark }: any) => {
  return (
    <div className="flex-1 flex flex-col gap-8">
                      {/* Expected Goals Summary */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="bg-bg-base p-4 rounded-xl border border-border-subtle shadow-inner text-center">
                          <div className="flex items-center justify-center gap-2 mb-2">
                            <TeamFlag team={matchH} size={20} />
                            <span className="text-sm font-bold text-text-main">{matchH}</span>
                          </div>
                          <div className="text-3xl font-black text-primary">{matchResults.probabilities.expected_goals_home.toFixed(2)}</div>
                          <div className="text-[10px] font-bold text-text-muted uppercase tracking-widest mt-1">xG {lang === 'en' ? 'Expected' : 'Esperados'}</div>
                        </div>
                        <div className="bg-bg-base p-4 rounded-xl border border-border-subtle shadow-inner text-center">
                          <div className="flex items-center justify-center gap-2 mb-2">
                            <TeamFlag team={matchA} size={20} />
                            <span className="text-sm font-bold text-text-main">{matchA}</span>
                          </div>
                          <div className="text-3xl font-black text-secondary">{matchResults.probabilities.expected_goals_away.toFixed(2)}</div>
                          <div className="text-[10px] font-bold text-text-muted uppercase tracking-widest mt-1">xG {lang === 'en' ? 'Expected' : 'Esperados'}</div>
                        </div>
                      </div>
                      {/* 1X2 Probabilities & Over/Under */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                         
                         {/* Match Outcome */}
                         <div className="bg-bg-base p-6 rounded-xl border border-border-subtle shadow-inner">
                           <h3 className="text-center font-bold text-sm mb-6 text-text-main uppercase tracking-widest">{lang === 'en' ? 'Match Outcome (1X2)' : 'Resultado del Partido (1X2)'}</h3>
                           <div className="space-y-5">
                             <div>
                               <div className="flex justify-between text-sm mb-2 font-bold">
                                 <span className="flex items-center gap-2"><TeamFlag team={matchH} size={14}/> {matchH} {lang === 'en' ? 'Win' : 'Gana'}</span>
                                 <span className="text-primary">{(matchResults.probabilities.home_win * 100).toFixed(1)}%</span>
                               </div>
                               <div className="h-2.5 bg-border-subtle rounded-full overflow-hidden shadow-inner">
                                 <div className="h-full bg-primary rounded-full shadow-[0_0_10px_rgba(0,244,133,0.5)]" style={{ width: `${matchResults.probabilities.home_win * 100}%` }}></div>
                               </div>
                             </div>
                             <div>
                               <div className="flex justify-between text-sm mb-2 font-bold">
                                 <span>{lang === 'en' ? 'Draw (Extends to ET)' : 'Empate (Lleva a Prórroga)'}</span>
                                 <span className="text-text-muted">{(matchResults.probabilities.draw * 100).toFixed(1)}%</span>
                               </div>
                               <div className="h-2.5 bg-border-subtle rounded-full overflow-hidden shadow-inner">
                                 <div className="h-full bg-slate-500 rounded-full" style={{ width: `${matchResults.probabilities.draw * 100}%` }}></div>
                               </div>
                             </div>
                             <div>
                               <div className="flex justify-between text-sm mb-2 font-bold">
                                 <span className="flex items-center gap-2"><TeamFlag team={matchA} size={14}/> {matchA} {lang === 'en' ? 'Win' : 'Gana'}</span>
                                 <span className="text-secondary">{(matchResults.probabilities.away_win * 100).toFixed(1)}%</span>
                               </div>
                               <div className="h-2.5 bg-border-subtle rounded-full overflow-hidden shadow-inner">
                                 <div className="h-full bg-secondary rounded-full shadow-[0_0_10px_rgba(230,0,126,0.5)]" style={{ width: `${matchResults.probabilities.away_win * 100}%` }}></div>
                               </div>
                             </div>

                             {/* To Advance / ET / Pens */}
                             <div className="pt-4 mt-2 border-t border-border-subtle space-y-3">
                               <h4 className="text-xs font-bold text-text-muted uppercase tracking-widest text-center mb-3">
                                 {lang === 'en' ? 'To Advance (Includes ET/Pens)' : 'Clasifica (Incluye Prórroga/Penales)'}
                               </h4>
                               <div className="flex items-center justify-between gap-4">
                                 <div className="flex-1">
                                   <div className="flex justify-between text-xs mb-1 font-bold">
                                     <span className="flex items-center gap-1.5"><TeamFlag team={matchH} size={12}/> {matchH}</span>
                                     <span className="text-primary">{((matchResults.probabilities.home_win + matchResults.probabilities.draw * 0.5) * 100).toFixed(1)}%</span>
                                   </div>
                                   <div className="h-1.5 bg-border-subtle rounded-full overflow-hidden">
                                     <div className="h-full bg-primary" style={{ width: `${(matchResults.probabilities.home_win + matchResults.probabilities.draw * 0.5) * 100}%` }}></div>
                                   </div>
                                 </div>
                                 <div className="text-[10px] font-bold text-text-muted flex items-center justify-center bg-bg-panel px-2 py-0.5 rounded border border-border-subtle">
                                   {lang === 'en' ? 'ADVANCE' : 'PASA'}
                                 </div>
                                 <div className="flex-1">
                                   <div className="flex justify-between text-xs mb-1 font-bold flex-row-reverse">
                                     <span className="flex items-center gap-1.5 flex-row-reverse"><TeamFlag team={matchA} size={12}/> {matchA}</span>
                                     <span className="text-secondary">{((matchResults.probabilities.away_win + matchResults.probabilities.draw * 0.5) * 100).toFixed(1)}%</span>
                                   </div>
                                   <div className="h-1.5 bg-border-subtle rounded-full overflow-hidden flex justify-end">
                                     <div className="h-full bg-secondary" style={{ width: `${(matchResults.probabilities.away_win + matchResults.probabilities.draw * 0.5) * 100}%` }}></div>
                                   </div>
                                 </div>
                               </div>
                               
                               <div className="flex justify-center items-center gap-6 text-[10px] text-text-muted font-bold pt-2">
                                 <span>{lang === 'en' ? 'ET/Pen Win:' : 'Gana en Prórroga/Pen:'} {matchH} <span className="text-primary">{(matchResults.probabilities.draw * 0.5 * 100).toFixed(1)}%</span></span>
                                 <span>{lang === 'en' ? 'ET/Pen Win:' : 'Gana en Prórroga/Pen:'} {matchA} <span className="text-secondary">{(matchResults.probabilities.draw * 0.5 * 100).toFixed(1)}%</span></span>
                               </div>
                             </div>

                           </div>
                         </div>

                         {/* Over/Under Markets */}
                         <div className="bg-bg-base p-6 rounded-xl border border-border-subtle shadow-inner flex flex-col">
                            <h3 className="text-center font-bold text-sm mb-4 text-text-main uppercase tracking-widest">{lang === 'en' ? 'Over/Under Markets' : 'Mercados Más/Menos'}</h3>
                            <div className="space-y-4">
                               {['0.5', '1.5', '2.5', '3.5', '4.5'].map(line => {
                                  const overProb = matchResults.over_under[line] || 0;
                                  const underProb = 1 - overProb;
                                  return (
                                    <div key={line} className="flex flex-col gap-1.5">
                                       <div className="flex justify-between text-xs font-bold text-text-main">
                                          <span className="flex items-center gap-1.5">
                                            <span className="text-tertiary font-black">{line}</span>
                                            <span>{lang === 'en' ? `Over` : `Más de`}</span>
                                            <span className="text-primary font-black">{(overProb * 100).toFixed(0)}%</span>
                                          </span>
                                          <span className="flex items-center gap-1.5">
                                            <span>{lang === 'en' ? `Under` : `Menos de`}</span>
                                            <span className="text-secondary font-black">{(underProb * 100).toFixed(0)}%</span>
                                          </span>
                                       </div>
                                       <div className="flex h-2.5 rounded-full overflow-hidden bg-border-subtle shadow-inner">
                                          <div className="bg-primary transition-all duration-500 rounded-l-full" style={{ width: `${overProb * 100}%` }}></div>
                                          <div className="bg-secondary transition-all duration-500 rounded-r-full" style={{ width: `${underProb * 100}%` }}></div>
                                       </div>
                                    </div>
                                  );
                               })}
                            </div>

                            {/* BTTS */}
                            <div className="mt-4 pt-4 border-t border-border-subtle">
                              <h4 className="text-center text-xs font-bold text-text-muted uppercase tracking-widest mb-3">{lang === 'en' ? 'Both Teams to Score (BTTS)' : 'Ambos Equipos Marcan (BTTS)'}</h4>
                              <div className="flex justify-between text-xs font-bold text-text-main mb-1.5">
                                <span className="text-primary">{lang === 'en' ? 'Yes' : 'Sí'} {(matchResults.btts * 100).toFixed(0)}%</span>
                                <span className="text-secondary">{lang === 'en' ? 'No' : 'No'} {((1 - matchResults.btts) * 100).toFixed(0)}%</span>
                              </div>
                              <div className="flex h-2.5 rounded-full overflow-hidden bg-border-subtle shadow-inner">
                                <div className="bg-primary transition-all duration-500 rounded-l-full" style={{ width: `${matchResults.btts * 100}%` }}></div>
                                <div className="bg-secondary transition-all duration-500 rounded-r-full" style={{ width: `${(1 - matchResults.btts) * 100}%` }}></div>
                              </div>
                            </div>
                         </div>
                      </div>
                      
                      {/* Poisson Distribution Curves */}
                      <div className="bg-bg-base p-6 rounded-xl border border-border-subtle shadow-inner">
                         <h3 className="text-center font-bold text-sm mb-2 text-text-main uppercase tracking-widest">{lang === 'en' ? 'Poisson Goal Distributions' : 'Distribuciones de Goles de Poisson'}</h3>
                         <p className="text-center text-[10px] text-text-muted mb-6">{lang === 'en' ? 'Exact probability of scoring N goals in 90 minutes' : 'Probabilidad exacta de marcar N goles en 90 minutos'}</p>
                         
                         <div className="h-64">
                           {(() => {
                              const distData = [];
                              for(let g = 0; g <= 5; g++) {
                                distData.push({
                                  goals: g,
                                  [matchH]: matchResults.score_distribution_home[g] * 100,
                                  [matchA]: matchResults.score_distribution_away[g] * 100
                                });
                              }
                              return (
                                <ResponsiveContainer width="100%" height="100%">
                                  <AreaChart data={distData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "#334155" : "#cbd5e1"} />
                                    <XAxis dataKey="goals" tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 12 }} />
                                    <YAxis tick={{ fill: isDark ? '#94a3b8' : '#475569', fontSize: 11 }} />
                                    <RechartsTooltip 
                                      contentStyle={tooltipStyle(isDark)} 
                                      formatter={(val: any) => `${Number(val).toFixed(1)}%`}
                                    />
                                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                                    <Area type="monotone" dataKey={matchH} stroke="#00F485" fill="#00F485" fillOpacity={0.3} strokeWidth={3} />
                                    <Area type="monotone" dataKey={matchA} stroke="#E6007E" fill="#E6007E" fillOpacity={0.3} strokeWidth={3} />
                                  </AreaChart>
                                </ResponsiveContainer>
                              );
                           })()}
                         </div>
                      </div>

                      {/* Scoreline Probability Matrix Grid */}
                      <div className="bg-bg-base p-6 rounded-xl border border-border-subtle shadow-inner">
                         <h3 className="text-center font-bold text-sm mb-2 text-text-main uppercase tracking-widest">
                           {lang === 'en' ? 'Scoreline Probability Matrix' : 'Matriz de Probabilidad de Resultados'}
                         </h3>
                         <p className="text-center text-[10px] text-text-muted mb-6">
                           {lang === 'en' ? 'Home goals (rows) vs Away goals (columns). Color intensity represents probability.' : 'Goles local (filas) vs Goles visitante (columnas). La intensidad del color representa la probabilidad.'}
                         </p>

                         {(() => {
                           const matrix = matchResults.joint_matrix;
                           if (!matrix) return null;
                           
                           // Determine max probability in the 0-5 grid to normalize opacity
                           let maxProb = 0.0001;
                           for (let h = 0; h <= 5; h++) {
                             for (let a = 0; a <= 5; a++) {
                               if (matrix[h] && matrix[h][a] > maxProb) {
                                 maxProb = matrix[h][a];
                               }
                             }
                           }

                           return (
                             <div className="flex flex-col items-center">
                               {/* Away Team Label Header */}
                               <div className="flex items-center gap-2 mb-3 text-xs font-bold text-text-muted uppercase tracking-wider">
                                 <span>{lang === 'en' ? 'Away:' : 'Visitante:'}</span>
                                 <TeamFlag team={matchA} size={14} />
                                 <span className="text-secondary">{matchA}</span>
                               </div>

                               <div className="w-full overflow-x-auto">
                                 <div className="min-w-[480px] max-w-xl mx-auto flex flex-col">
                                   {/* Column Headers (Away Goals) */}
                                   <div className="flex">
                                     {/* Empty top-left cell */}
                                     <div className="w-16 h-8 flex items-center justify-center text-[10px] font-bold text-text-muted uppercase tracking-wider border-r border-b border-border-subtle">
                                       {lang === 'en' ? 'H \\ A' : 'L \\ V'}
                                     </div>
                                     {[0, 1, 2, 3, 4, 5].map(a => (
                                       <div key={a} className="flex-1 h-8 flex flex-col items-center justify-center border-b border-border-subtle font-mono text-xs font-bold text-text-main">
                                         <span>{a}</span>
                                       </div>
                                     ))}
                                   </div>

                                   {/* Matrix Rows */}
                                   {[0, 1, 2, 3, 4, 5].map(h => (
                                     <div key={h} className="flex">
                                       {/* Row Header (Home Goals) */}
                                       <div className="w-16 h-12 flex items-center justify-center border-r border-border-subtle font-mono text-xs font-bold text-text-main">
                                         <span>{h}</span>
                                       </div>

                                       {/* Cells */}
                                       {[0, 1, 2, 3, 4, 5].map(a => {
                                         const prob = (matrix[h] && matrix[h][a]) || 0;
                                         const pct = (prob * 100).toFixed(1);
                                         
                                         let color = ''; 
                                         let outcomeText = '';
                                         if (h > a) {
                                           color = '0, 244, 133'; // primary (green)
                                           outcomeText = lang === 'en' ? `${matchH} Win` : `Gana ${matchH}`;
                                         } else if (h < a) {
                                           color = '230, 0, 126'; // secondary (pink)
                                           outcomeText = lang === 'en' ? `${matchA} Win` : `Gana ${matchA}`;
                                         } else {
                                           color = '0, 163, 224'; // tertiary (cyan)
                                           outcomeText = lang === 'en' ? 'Draw' : 'Empate';
                                         }
                                         
                                         const relativeOpacity = maxProb > 0 ? (prob / maxProb) * 0.85 : 0;
                                         
                                         return (
                                           <div 
                                             key={a} 
                                             className="flex-1 h-12 border-b border-r border-border-subtle flex flex-col items-center justify-center relative group/cell cursor-help transition-all hover:scale-[1.03] hover:z-10 hover:shadow-lg"
                                             style={{
                                               backgroundColor: prob > 0.0005 ? `rgba(${color}, ${relativeOpacity})` : 'transparent',
                                             }}
                                           >
                                             <span className={`font-mono text-xs font-bold ${prob > 0.005 ? 'text-text-main drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]' : 'text-text-muted/65'}`}>
                                               {pct}%
                                             </span>

                                             {/* Tooltip on hover */}
                                             <div className={`absolute hidden group-hover/cell:flex flex-col bg-bg-panel border border-border-subtle rounded-lg p-2 shadow-2xl z-[100] pointer-events-none min-w-[140px] text-center ${h < 2 ? 'top-full mt-2' : 'bottom-full mb-2'} ${a < 2 ? 'left-0' : a > 3 ? 'right-0' : 'left-1/2 -translate-x-1/2'}`}>
                                               <div className="text-[10px] font-bold text-text-muted uppercase tracking-widest mb-1">{outcomeText}</div>
                                               <div className="font-mono text-sm font-black text-text-main">{h} - {a}</div>
                                               <div className="text-xs font-bold text-primary">{(prob*100).toFixed(2)}%</div>
                                             </div>
                                           </div>
                                         );
                                       })}
                                     </div>
                                   ))}
                                 </div>
                               </div>

                               {/* Home Team Label Header */}
                               <div className="flex items-center gap-2 mt-4 text-xs font-bold text-text-muted uppercase tracking-wider">
                                 <span>{lang === 'en' ? 'Home:' : 'Local:'}</span>
                                 <TeamFlag team={matchH} size={14} />
                                 <span className="text-primary">{matchH}</span>
                               </div>

                               {/* Legend */}
                               <div className="flex gap-4 mt-6 text-[10px] font-bold text-text-muted uppercase tracking-wider bg-bg-panel/50 px-4 py-2 rounded-lg border border-border-subtle">
                                 <div className="flex items-center gap-1.5">
                                   <div className="w-3 h-3 rounded-sm bg-primary/45 border border-primary/75"></div>
                                   <span>{lang === 'en' ? 'Home Win' : 'Gana Local'}</span>
                                 </div>
                                 <div className="flex items-center gap-1.5">
                                   <div className="w-3 h-3 rounded-sm bg-tertiary/45 border border-tertiary/75"></div>
                                   <span>{lang === 'en' ? 'Draw' : 'Empate'}</span>
                                 </div>
                                 <div className="flex items-center gap-1.5">
                                   <div className="w-3 h-3 rounded-sm bg-secondary/45 border border-secondary/75"></div>
                                   <span>{lang === 'en' ? 'Away Win' : 'Gana Visitante'}</span>
                                 </div>
                                </div>
                             </div>
                           );
                         })()}
                      </div>

                    </div>
  );
};
