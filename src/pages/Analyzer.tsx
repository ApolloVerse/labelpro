import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell, LabelList } from 'recharts';
import { useProducts } from '../hooks/useProducts';

const Analyzer = () => {
  const { products, isLoading, isDeveloper } = useProducts();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [rankingMode, setRankingMode] = useState<'top' | 'bottom'>('top');
  const [isMetricsOpen, setIsMetricsOpen] = useState(false);
  const [isAuditOpen, setIsAuditOpen] = useState(false);



  // Helper to parse speed string to number
  const parseSpeed = (speedStr: string): number => {
    if (!speedStr) return 0;
    const match = speedStr.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : 0;
  };

  // 1. Process Data
  const analysisData = useMemo(() => {
    if (!products.length) return null;

    const statsByName: Record<string, { 
      totalSpeed: number, 
      count: number, 
      maxSpeed: number, 
      minSpeed: number,
      history: { date: string, speed: number, timestamp: number, obs: { id: string, text: string, timestamp: number, date: string }[] }[]
    }> = {};

    products.forEach(p => {
      const speed = parseSpeed(p.maxSpeed || p.speed || '');
      const name = p.name ? p.name.toUpperCase().trim() : 'SEM NOME';
      const timestamp = p.updatedAt || p.createdAt || 0;
      const dateKey = new Date(timestamp).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

      // Product Stats
      if (!statsByName[name]) {
        statsByName[name] = { totalSpeed: 0, count: 0, maxSpeed: 0, minSpeed: Infinity, history: [] };
      }
      statsByName[name].totalSpeed += speed;
      statsByName[name].count += 1;
      if (speed > statsByName[name].maxSpeed) statsByName[name].maxSpeed = speed;
      if (speed < statsByName[name].minSpeed) statsByName[name].minSpeed = speed;

      statsByName[name].history.push({
        date: dateKey,
        speed,
        timestamp,
        obs: p.observations || []
      });
    });

    const allProductNames = Object.keys(statsByName).sort();

    const filteredNames = allProductNames.filter(name => 
      searchTerm ? name.includes(searchTerm) : true
    );

    const ranking = filteredNames
      .map(name => ({
        name,
        avgSpeed: Math.round(statsByName[name].totalSpeed / statsByName[name].count),
        lastObs: statsByName[name].history.sort((a,b) => b.timestamp - a.timestamp)[0]?.obs || [],
        maxSpeed: statsByName[name].maxSpeed
      }))
      .sort((a, b) => rankingMode === 'top' ? b.avgSpeed - a.avgSpeed : a.avgSpeed - b.avgSpeed);

    // 2. Análise de Perímetro vs Velocidade Permitida
    const limitAnalysis = products
      .filter(p => p.perimeter && (p.maxSpeed || p.speed))
      .map(p => {
        const perim = parseFloat(p.perimeter!.replace(',', '.'));
        const speed = parseSpeed(p.maxSpeed || p.speed || '');
        let limit = 0;
        
        if (!isNaN(perim)) {
          if (perim < 700) limit = 170;
          else if (perim <= 730) limit = 220;
          else limit = 250;
        }

        const isOverLimit = limit > 0 && speed > limit;

        return {
          id: p.id,
          name: p.name,
          perimeter: perim,
          speed,
          limit,
          isOverLimit
        };
      })
      .filter(item => !isNaN(item.perimeter) && item.limit > 0)
      .sort((a, b) => (b.isOverLimit === a.isOverLimit ? b.speed - a.speed : b.isOverLimit ? 1 : -1)); // Sort by over limit first, then speed

    return { 
      ranking,
      limitAnalysis,
      globalStats: {
        avg: products.length > 0 ? Math.round(products.reduce((acc, p) => acc + parseSpeed(p.maxSpeed || p.speed || ''), 0) / products.length) : 0,
        total: products.length
      }
    };
  }, [products, searchTerm, rankingMode]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 min-h-screen gap-4">
        <span className="material-symbols-outlined animate-spin text-primary text-6xl">analytics</span>
        <p className="font-black text-slate-500 uppercase tracking-widest animate-pulse">Cruzando Dados...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-2xl lg:max-w-6xl mx-auto w-full pb-32 lg:pb-12 px-4 lg:px-8 selection:bg-primary/30">
      <header className="sticky top-0 z-40 bg-[var(--bg-app)]/95 backdrop-blur-md py-4 mb-6">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navigate('/')} className="size-11 flex items-center justify-center rounded-2xl bg-[var(--card-bg)] shadow-premium border border-[var(--card-border)] active:scale-95 transition-all">
            <span className="material-symbols-outlined text-[var(--text-main)]">arrow_back</span>
          </button>
          <div className="flex flex-col items-center">
             <h1 className="text-[10px] font-black tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 leading-none">ANÁLISE</h1>
             <h2 className="text-xl font-black text-[var(--text-main)] mt-1">Inteligência Apollo</h2>
          </div>
          <div className="size-11 bg-primary/20 rounded-2xl flex items-center justify-center">
             <span className="material-symbols-outlined text-primary font-bold">query_stats</span>
          </div>
        </div>

        {/* Global Stats Horizontal */}
        <div className="mb-6">
            <div className="card-premium p-4 flex flex-col items-center">
                <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Amostras de Produção</p>
                <div className="flex items-baseline gap-1">
                    <p className="text-3xl font-black text-[var(--text-main)] leading-none tabular-nums">{analysisData?.globalStats.total}</p>
                    <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase">Itens Analisados</p>
                </div>
            </div>
        </div>

        <div className="space-y-3">
            <div className="flex bg-[var(--card-bg)] p-1 rounded-2xl border border-[var(--card-border)] shadow-inner group focus-within:border-primary/40 transition-all">
                <div className="flex items-center pl-3 pr-2 text-primary">
                    <span className="material-symbols-outlined text-xl">search</span>
                </div>
                <input 
                    type="text" 
                    placeholder="Filtrar por nome do produto..."
                    className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-2 text-[var(--text-main)] placeholder:text-slate-400 font-bold"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

        </div>
      </header>

      <main className="space-y-8">
        


        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }} className="card-premium p-6">
            <h3 className="text-xs font-black text-[var(--text-main)] uppercase tracking-tight flex items-center gap-2 mb-6">
                <span className="material-symbols-outlined text-primary">analytics</span>
                GRÁFICO DE PERFORMANCE (TODOS)
            </h3>
            
            <div className="w-full overflow-x-auto pb-4 custom-scrollbar">
                <div style={{ width: `${Math.max(600, (analysisData?.ranking.length || 0) * 45)}px`, height: '300px' }} className="mt-4">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart 
                            data={analysisData?.ranking} 
                            margin={{ top: 20, right: 0, left: 0, bottom: 40 }}
                        >
                            <XAxis 
                                dataKey="name" 
                                type="category" 
                                tick={{ fontSize: 8, fontWeight: 900, fill: 'currentColor', opacity: 0.7 }} 
                                axisLine={false} 
                                tickLine={false}
                                angle={-45}
                                textAnchor="end"
                                interval={0}
                            />
                            <YAxis type="number" hide domain={[0, 250]} />
                            <Tooltip 
                                cursor={{ fill: 'rgba(109, 240, 22, 0.05)' }} 
                                contentStyle={{ 
                                    borderRadius: '16px', 
                                    border: 'none', 
                                    backgroundColor: 'var(--card-bg)', 
                                    color: 'var(--text-main)',
                                    fontSize: '12px',
                                    fontWeight: '900',
                                    boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'
                                }} 
                                labelStyle={{ color: '#6DF016' }}
                            />
                            <Bar 
                                dataKey="avgSpeed" 
                                radius={[4, 4, 0, 0]} 
                                barSize={16}
                            >
                                <LabelList 
                                    dataKey="avgSpeed" 
                                    position="top" 
                                    style={{ fill: 'currentColor', fontSize: '10px', fontWeight: '900', opacity: 0.9 }}
                                    offset={8}
                                />
                                {analysisData?.ranking.map((_entry, index) => (
                                    <Cell 
                                        key={`cell-${index}`} 
                                        fill={rankingMode === 'top' ? '#86EFAC' : '#EF4444'} 
                                    />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
            
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mt-4 text-center">Velocidade Média em metros/minuto</p>
        </motion.div>

        {/* Detailed Ranking List */}
        <div className="card-premium overflow-hidden">
           <button 
              onClick={() => setIsMetricsOpen(!isMetricsOpen)}
              className="w-full p-6 bg-[var(--card-bg)] border-b border-[var(--card-border)] flex items-center justify-between hover:bg-[var(--bg-app)] transition-colors text-left"
           >
              <div>
                  <h3 className="text-sm font-black text-[var(--text-main)] uppercase tracking-tight flex items-center gap-2">
                    <span className={`material-symbols-outlined transition-transform duration-300 ${isMetricsOpen ? 'rotate-180' : ''}`}>expand_more</span>
                    Métricas por Produto
                  </h3>
                  <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mt-1 ml-8">Comparativo de Médias</p>
              </div>
              <div 
                className="flex bg-[var(--card-bg)] p-1 rounded-xl shadow-inner border border-[var(--card-border)]"
                onClick={(e) => e.stopPropagation()}
              >
                <button 
                    onClick={() => setRankingMode('top')}
                    className={`text-[9px] font-black px-4 py-2 rounded-lg transition-all ${rankingMode === 'top' ? 'bg-primary text-black shadow-lg shadow-primary/20' : 'text-slate-500 dark:text-slate-400'}`}
                >
                    MAIS VELOZES
                </button>
                <button 
                    onClick={() => setRankingMode('bottom')}
                    className={`text-[9px] font-black px-4 py-2 rounded-lg transition-all ${rankingMode === 'bottom' ? 'bg-red-500 text-white shadow-lg shadow-red-500/20' : 'text-slate-500 dark:text-slate-400'}`}
                >
                    MAIS LENTOS
                </button>
              </div>
           </button>

           {isMetricsOpen && (
             <div className="divide-y divide-[var(--card-border)]">
            {analysisData?.ranking.map((p, i) => (
              <motion.div 
                initial={{ opacity: 0 }} 
                animate={{ opacity: 1 }} 
                transition={{ delay: i * 0.05 }}
                key={p.name} 
                className="p-5 hover:bg-primary/5 transition-colors cursor-default"
              >
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-4 flex-1 min-w-0">
                    <span className={`text-[11px] font-black size-7 flex items-center justify-center rounded-xl shrink-0 ${rankingMode === 'top' ? 'bg-primary/10 text-primary border border-primary/20' : 'bg-red-500/10 text-red-500 border border-red-500/20'}`}>
                      #{i + 1}
                    </span>
                    <div className="truncate">
                        <p className="font-black text-[14px] uppercase text-[var(--text-main)] truncate tracking-tight">{p.name}</p>
                        <p className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-0.5">Média: {p.avgSpeed} mts • Pico: {p.maxSpeed}</p>
                    </div>
                  </div>
                  <div className="text-right ml-4">
                    <div className={`text-2xl font-black tabular-nums ${rankingMode === 'top' ? 'text-primary' : 'text-red-500'}`}>{p.avgSpeed}</div>
                  </div>
                </div>
                {isDeveloper && p.lastObs.length > 0 && (
                  <div className="mt-3 ml-11 p-3 bg-[var(--bg-app)] rounded-2xl border border-[var(--card-border)] italic">
                    <p className="text-[10px] text-slate-600 dark:text-slate-400 leading-relaxed">
                      "{p.lastObs[0].text}"
                    </p>
                  </div>
                )}
              </motion.div>
            ))}
             </div>
           )}
        </div>

        {/* Análise de Limite de Velocidade por Perímetro */}
        <div className="card-premium overflow-hidden">
           <button 
              onClick={() => setIsAuditOpen(!isAuditOpen)}
              className="w-full p-6 bg-[var(--card-bg)] border-b border-[var(--card-border)] hover:bg-[var(--bg-app)] transition-colors text-left"
           >
              <h3 className="text-sm font-black text-[var(--text-main)] uppercase tracking-tight flex items-center gap-2">
                <span className={`material-symbols-outlined transition-transform duration-300 ${isAuditOpen ? 'rotate-180' : ''}`}>expand_more</span>
                <span className="material-symbols-outlined text-primary ml-1">speed</span>
                Auditoria de Velocidade vs Perímetro
              </h3>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase mt-2 ml-10">
                Regras: &lt; 700 (Até 170) | 700 a 730 (Até 220) | &gt; 730 (Até 250)
              </p>
           </button>
           
           {isAuditOpen && (
             <div className="divide-y divide-[var(--card-border)]">
              {analysisData?.limitAnalysis.map((item, i) => (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: i * 0.05 }}
                  key={item.id}
                  className={`p-5 transition-colors cursor-default ${item.isOverLimit ? 'bg-red-500/5 hover:bg-red-500/10' : 'hover:bg-primary/5'}`}
                >
                  <div className="flex justify-between items-center">
                    <div className="flex flex-col min-w-0 flex-1">
                      <p className="font-black text-[14px] uppercase text-[var(--text-main)] truncate tracking-tight">{item.name}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">Perímetro: <span className="text-[var(--text-main)]">{item.perimeter}</span></span>
                        <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase">Limite: <span className="text-[var(--text-main)]">{item.limit}</span></span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end ml-4">
                      <div className={`text-xl font-black tabular-nums flex items-center gap-1 ${item.isOverLimit ? 'text-red-500' : 'text-primary'}`}>
                        {item.speed}
                        {item.isOverLimit && <span className="material-symbols-outlined text-sm">warning</span>}
                      </div>
                      <span className={`text-[8px] font-black uppercase tracking-widest mt-0.5 ${item.isOverLimit ? 'text-red-500/70' : 'text-primary/70'}`}>
                        {item.isOverLimit ? 'Acima do Limite' : 'Dentro do Limite'}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
              
              {(!analysisData?.limitAnalysis || analysisData.limitAnalysis.length === 0) && (
                <div className="p-8 text-center text-slate-400 dark:text-slate-500 font-bold text-xs uppercase tracking-widest">
                  Nenhum dado com perímetro e velocidade para auditar
                </div>
              )}
             </div>
           )}
        </div>

        {/* Sync Status Footer */}
        <div className="pb-8 flex flex-col items-center gap-2">
            <div className="flex items-center gap-1.5 opacity-40">
                <div className="size-1.5 bg-primary rounded-full animate-pulse" />
                <span className="text-[7px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Dados Sincronizados em Tempo Real</span>
            </div>
            <p className="text-[8px] font-black text-slate-300 dark:text-slate-700 uppercase tracking-[0.4em]">Apollo Intelligence v2.4.24</p>

        </div>

      </main>
    </div>
  );
};

export default Analyzer;
