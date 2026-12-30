import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useProducts } from '../hooks/useProducts';
import { motion } from 'framer-motion';

const Home = () => {
  const { products, isLoading, isOnline, isDeveloper } = useProducts();
  const [searchPerimeter, setSearchPerimeter] = useState('');

  // Busca por perímetro
  const filteredResults = useMemo(() => {
    if (searchPerimeter.trim().length === 0) return [];
    
    // 1. Filtramos os produtos que dão match no perímetro
    const matchedProducts = products.filter(p => 
      p.perimeter && p.perimeter.toString().toLowerCase().includes(searchPerimeter.toLowerCase())
    );

    // 2. Para cada produto encontrado, vamos buscar o corte ORIGINAL mais recente para aquele perímetro exato
    // Isso garante que se o usuário pesquisar "650", todos os resultados mostrem o corte do "650" mais recente salvo.
    return matchedProducts.map(p => {
        const globalLatestForThisPerimeter = products
            .filter(item => item.perimeter === p.perimeter && item.cut)
            .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0))[0];
        
        return {
            ...p,
            cut: globalLatestForThisPerimeter ? globalLatestForThisPerimeter.cut : p.cut
        };
    }).slice(0, 5);
  }, [products, searchPerimeter]);
  

  // Pegamos os 10 mais recentes
  const recentProducts = useMemo(() => {
    return [...products]
      .sort((a, b) => {
        const timeA = a.updatedAt || a.createdAt || 0;
        const timeB = b.updatedAt || b.createdAt || 0;
        return timeB - timeA;
      })
      .slice(0, 10);
  }, [products]);

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  // Cálculo de produtos adicionados ou atualizados nas últimas 24h
  const updatedRegistriesCount = useMemo(() => {
    const oneDayAgo = now - 24 * 60 * 60 * 1000;
    return products.filter(p => Math.max(p.updatedAt || 0, p.createdAt || 0) > oneDayAgo).length;
  }, [products, now]);

  const getRelativeTime = (time: number) => {
    const diff = Math.floor((now - time) / 60000); // in minutes
    if (diff < 1) return 'Sincronizado agora';
    if (diff < 60) return `Atualizado há ${diff} min`;
    const hours = Math.floor(diff / 60);
    if (hours < 24) return `Concluído há ${hours} hora${hours > 1 ? 's' : ''}`;
    const days = Math.floor(hours / 24);
    return `Há ${days} dia${days > 1 ? 's' : ''}`;
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[var(--bg-app)]/95 backdrop-blur-xl transition-all">
        <div className="flex items-center p-6 justify-between max-w-5xl mx-auto w-full">
        <div className="flex items-center gap-4">
          <div className="bg-primary size-12 rounded-2xl flex items-center justify-center shadow-[0_8px_20px_rgba(109,240,22,0.3)]">
            <span className="material-symbols-outlined text-[28px] text-black font-bold">rocket_launch</span>
          </div>
          <div className="flex flex-col">
            <h1 className="text-[10px] font-black tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 leading-none">APOLLO</h1>
            <h2 className="text-xl font-black text-[var(--text-main)] mt-1">Olá, {isDeveloper ? 'Lino' : 'Visitante'}</h2>
          </div>
        </div>
        <div className="flex items-center gap-3">
            <div className="relative">
                <div className="bg-[var(--card-bg)] size-11 rounded-2xl flex items-center justify-center shadow-premium border border-[var(--card-border)] cursor-pointer active:scale-95 transition-all">
                    <span className="material-symbols-outlined text-slate-700 dark:text-slate-300">notifications</span>
                </div>
                {isOnline && (
                    <div className="absolute top-2 right-2 size-2.5 border-2 border-white dark:border-slate-800 rounded-full bg-primary animate-pulse" />
                )}
            </div>
        </div>
        </div>
      </header>

      <main className="flex-1 pb-32 lg:pb-12 max-w-5xl mx-auto w-full">
        {/* Painel Inicial (Cards) - Precisely matching the image */}
        <section className="px-6 py-4">
          <div className="grid grid-cols-2 gap-4">
            
            {/* Card 1 - Total Salvos */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="card-premium p-6 flex flex-col justify-between min-h-[160px]">
              <div className="flex items-center justify-between mb-2">
                <div className="bg-[#6DF016]/10 size-12 rounded-2xl flex items-center justify-center">
                  <span className="material-symbols-outlined text-[#6DF016] text-2xl font-bold fill-1">database</span>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-[14px] font-medium text-slate-400 dark:text-slate-500 mb-1">Total Salvos</p>
                <p className="text-[36px] font-black text-[var(--text-main)] leading-none tabular-nums tracking-tighter">
                    {products.length}
                </p>
              </div>
            </motion.div>

            {/* Card 2 - Registros Atualizados */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="card-premium p-6 flex flex-col justify-between min-h-[160px]">
              <div className="flex items-center justify-between mb-2">
                <div className="bg-[#6DF016]/10 size-12 rounded-2xl flex items-center justify-center">
                  <span className="material-symbols-outlined text-[#6DF016] text-2xl font-bold fill-1">update</span>
                </div>
              </div>
              <div className="mt-4">
                <p className="text-[14px] font-medium text-slate-400 dark:text-slate-500 mb-1">Registros Atualizados</p>
                <p className="text-[36px] font-black text-[var(--text-main)] leading-none tabular-nums tracking-tighter">
                    {updatedRegistriesCount}
                </p>
              </div>
            </motion.div>

          </div>
        </section>

        {/* Buscador de Perímetro */}
        <section className="px-6 py-2">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card-premium p-6 border-primary/30 dark:border-primary/20 bg-primary/5"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="bg-primary size-10 rounded-xl flex items-center justify-center shadow-[0_4px_12px_rgba(109,240,22,0.3)]">
                <span className="material-symbols-outlined text-black font-bold">query_stats</span>
              </div>
              <div>
                <h3 className="text-[16px] font-black text-[var(--text-main)] leading-tight uppercase tracking-tight">Cálculo de Corte</h3>
                <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Encontre o corte pelo perímetro</p>
              </div>
            </div>
            
            <div className="relative group">
              <input 
                type="text" 
                inputMode="decimal"
                value={searchPerimeter}
                onChange={(e) => setSearchPerimeter(e.target.value.toUpperCase())}
                placeholder="EX: 177.80"
                className="w-full h-14 bg-[var(--card-bg)] rounded-2xl px-5 pr-12 text-[var(--text-main)] font-black text-xl uppercase placeholder:text-slate-300 dark:placeholder:text-slate-700 focus:ring-2 ring-primary/30 outline-none transition-all border border-[var(--card-border)] shadow-inner"
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                {searchPerimeter && (
                  <button onClick={() => setSearchPerimeter('')} className="size-8 rounded-lg flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                    <span className="material-symbols-outlined text-slate-400 text-[20px]">close</span>
                  </button>
                )}
                <span className="material-symbols-outlined text-primary font-bold">straighten</span>
              </div>
            </div>

            {filteredResults.length > 0 ? (
              <div className="mt-4 space-y-3">
                {filteredResults.map(p => (
                   <motion.div 
                    initial={{ opacity: 0, x: -10 }} 
                    animate={{ opacity: 1, x: 0 }}
                    key={p.id}
                   >
                    {isDeveloper ? (
                      <Link 
                          to={`/produto/${p.id}`}
                          className="p-4 bg-[var(--card-bg)] rounded-2xl border border-[var(--card-border)] flex items-center justify-between shadow-sm hover:shadow-lg hover:shadow-primary/5 hover:border-primary/20 transition-all active:scale-[0.98] group"
                      >
                          <div className="flex flex-col gap-0.5">
                              <p className="text-[10px] uppercase font-black text-slate-400 dark:text-slate-500 tracking-widest truncate max-w-[150px]">{p.name}</p>
                              <div className="flex items-center gap-2">
                                  <span className="text-[13px] font-bold text-[var(--text-main)]">P: {p.perimeter}</span>
                              </div>
                          </div>
                          <div className="flex flex-col items-end">
                              <span className="text-[10px] uppercase font-black text-primary tracking-widest">Corte Encontrado</span>
                              <span className="text-[22px] font-black text-primary leading-none mt-0.5 group-hover:scale-110 transition-transform origin-right">{p.cut || 'S/D'}</span>
                          </div>
                      </Link>
                    ) : (
                      <div className="p-4 bg-[var(--card-bg)] rounded-2xl border border-[var(--card-border)] flex items-center justify-between shadow-sm">
                          <div className="flex flex-col gap-0.5">
                              <p className="text-[10px] uppercase font-black text-slate-400 dark:text-slate-500 tracking-widest truncate max-w-[150px]">{p.name}</p>
                              <div className="flex items-center gap-2">
                                  <span className="text-[13px] font-bold text-[var(--text-main)]">P: {p.perimeter}</span>
                              </div>
                          </div>
                          <div className="flex flex-col items-end">
                              <span className="text-[10px] uppercase font-black text-primary tracking-widest">Corte Encontrado</span>
                              <span className="text-[22px] font-black text-primary leading-none mt-0.5">{p.cut || 'S/D'}</span>
                          </div>
                      </div>
                    )}
                   </motion.div>
                ))}
              </div>
            ) : searchPerimeter.length > 1 && (
               <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 p-4 text-center">
                  <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Nenhum corte para "{searchPerimeter}"</p>
               </motion.div>
            )}
          </motion.div>
        </section>

        {/* Mais Recentes Section (Admin only) */}
        {isDeveloper && (
        <section className="px-6 mt-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-[20px] font-black text-[var(--text-main)] tracking-tight">Mais Recentes</h3>
            <Link to="/produtos" className="text-[#6DF016] text-sm font-black uppercase tracking-widest hover:brightness-110">Ver todos</Link>
          </div>
          
          <div className="space-y-4">
            {isLoading ? (
              <div className="flex justify-center p-12 card-premium">
                <span className="material-symbols-outlined animate-spin-slow text-primary text-4xl">sync</span>
              </div>
            ) : recentProducts.length === 0 ? (
               <div className="p-8 card-premium border-dashed border-2 flex flex-col items-center justify-center text-slate-400">
                  <span className="material-symbols-outlined text-4xl mb-2 opacity-20">inventory_2</span>
                  <p className="text-[11px] font-bold uppercase tracking-widest">Nenhum registro ainda.</p>
               </div>
            ) : (
              recentProducts.map((product, idx) => (
                <motion.div 
                    initial={{ opacity: 0, x: -20 }} 
                    animate={{ opacity: 1, x: 0 }} 
                    transition={{ delay: idx * 0.05 }}
                    key={product.id}
                >
                    <Link to={`/produto/${product.id}`} className="flex items-center gap-4 p-4 card-premium hover:shadow-xl transition-all group active:scale-[0.98]">
                    <div className="shrink-0 size-16 bg-[var(--card-bg)] rounded-[22px] overflow-hidden flex items-center justify-center border border-[var(--card-border)] transition-transform group-hover:scale-105">
                        {product.image ? (
                        <img src={product.image} alt={product.name} className="w-full h-full object-cover" />
                        ) : (
                        <span className="material-symbols-outlined text-primary text-[32px] opacity-80 font-bold">
                            {idx % 4 === 0 ? 'language' : idx % 4 === 1 ? 'wine_bar' : idx % 4 === 2 ? 'qr_code_scanner' : 'inventory_2'}
                        </span>
                        )}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="font-black text-[14px] text-[var(--text-main)] truncate uppercase tracking-tight leading-tight mb-1">{product.name}</p>
                        <p className="text-[11px] font-medium text-slate-400 dark:text-slate-500 tracking-wide">
                        {getRelativeTime(product.updatedAt || product.createdAt)}
                        </p>
                    </div>
                    <div className="flex items-center justify-center shrink-0 size-10 rounded-full group-hover:bg-primary/10 transition-colors">
                        <span className="material-symbols-outlined text-slate-300 dark:text-slate-600 text-[24px] group-hover:text-primary group-hover:translate-x-1 transition-all">chevron_right</span>
                    </div>
                    </Link>
                </motion.div>
              ))
            )}
          </div>
        </section>
        )}

      </main>
    </>
  );
};

export default Home;
