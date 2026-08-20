import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import type { Observation } from "../types";
import { useProducts } from "../hooks/useProducts";

const FaultLibrary = () => {
  const { products, isLoading } = useProducts();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [hasSearched, setHasSearched] = useState(false);

  const matchedObservations = useMemo(() => {
    if (!searchTerm.trim()) return [];
    const term = searchTerm.toLowerCase();
    const results: { productName: string; productId: string; obs: Observation }[] = [];
    products.forEach(p => {
      (p.observations || []).forEach(o => {
        if (o.text?.toLowerCase().includes(term)) {
          results.push({ productName: p.name || "SEM NOME", productId: p.id, obs: o });
        }
      });
    });
    return results.sort((a, b) => b.obs.timestamp - a.obs.timestamp);
  }, [products, searchTerm]);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 min-h-screen gap-4">
        <span className="material-symbols-outlined animate-spin text-primary text-6xl">menu_book</span>
        <p className="font-black text-slate-500 uppercase tracking-widest animate-pulse">Carregando Biblioteca...</p>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-2xl mx-auto w-full pb-32 px-4 selection:bg-primary/30">
      <header className="sticky top-0 z-40 bg-[var(--bg-app)]/95 backdrop-blur-md py-4 mb-6">
        <div className="flex items-center justify-between mb-5">
          <button onClick={() => navigate("/")} className="size-11 flex items-center justify-center rounded-2xl bg-[var(--card-bg)] shadow-premium border border-[var(--card-border)] active:scale-95 transition-all">
            <span className="material-symbols-outlined text-[var(--text-main)]">arrow_back</span>
          </button>
          <div className="flex flex-col items-center">
            <h1 className="text-[10px] font-black tracking-[0.2em] uppercase text-slate-400 dark:text-slate-500 leading-none">APOLLO INTELLIGENCE</h1>
            <h2 className="text-xl font-black text-[var(--text-main)] mt-1">Biblioteca de Falhas</h2>
          </div>
          <div className="size-11 bg-primary/20 rounded-2xl flex items-center justify-center">
            <span className="material-symbols-outlined text-primary font-bold">menu_book</span>
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex bg-[var(--card-bg)] border border-[var(--card-border)] rounded-2xl overflow-hidden shadow-inner focus-within:border-primary/50 transition-all">
            <div className="flex items-center pl-4 pr-2 text-primary">
              <span className="material-symbols-outlined text-xl">search</span>
            </div>
            <input
              type="text"
              placeholder="Descreva o problema..."
              className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-3.5 text-[var(--text-main)] placeholder:text-slate-400 font-bold uppercase"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value.toUpperCase()); setHasSearched(false); }}
              onKeyDown={(e) => { if (e.key === "Enter") setHasSearched(true); }}
            />
            {searchTerm && (
              <button onClick={() => { setSearchTerm(""); setHasSearched(false); }} className="pr-3 text-slate-400 hover:text-primary transition-colors">
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            )}
          </div>
          <button
            onClick={() => setHasSearched(true)}
            disabled={!searchTerm.trim()}
            className="w-full h-12 bg-primary text-black font-black uppercase tracking-widest text-sm rounded-2xl shadow-lg shadow-primary/20 hover:brightness-110 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-lg">troubleshoot</span>
            BUSCAR SOLUCOES
          </button>
        </div>
      </header>

      <main className="space-y-6">
        {!hasSearched && !searchTerm && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center justify-center py-16 gap-4 text-center">
            <div className="size-24 bg-primary/10 rounded-3xl flex items-center justify-center mb-2">
              <span className="material-symbols-outlined text-primary text-5xl">menu_book</span>
            </div>
            <h3 className="text-lg font-black text-[var(--text-main)] uppercase tracking-tight">Base de Conhecimento</h3>
            <p className="text-xs font-bold text-slate-400 dark:text-slate-500 max-w-xs leading-relaxed uppercase tracking-widest">
              Digite o problema que voce esta enfrentando e o sistema ira buscar solucoes registradas nas observacoes de todos os produtos
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 w-full max-w-xs">
              {["VELOCIDADE", "CORTE", "PAPEL", "CHAGRIM"].map(tag => (
                <button key={tag} onClick={() => { setSearchTerm(tag); setHasSearched(true); }} className="px-4 py-2.5 bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl text-xs font-black text-slate-500 hover:border-primary/40 hover:text-primary transition-all">
                  {tag}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        <AnimatePresence>
          {(hasSearched || searchTerm) && matchedObservations.length > 0 && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-black text-primary uppercase tracking-tight flex items-center gap-2">
                  <span className="material-symbols-outlined text-sm">check_circle</span>
                  {matchedObservations.length} SOLUCOES ENCONTRADAS
                </h3>
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">"{searchTerm}"</span>
              </div>
              <div className="space-y-3">
                {matchedObservations.map((item, idx) => (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.04 }}
                    key={`${item.productId}-${idx}`}
                    className="p-4 bg-[var(--card-bg)] rounded-2xl border border-[var(--card-border)] hover:border-primary/30 transition-all shadow-premium"
                  >
                    <div className="flex items-center gap-2 mb-3">
                      <span className="size-6 bg-primary/15 rounded-lg flex items-center justify-center shrink-0">
                        <span className="text-[10px] font-black text-primary">#{idx + 1}</span>
                      </span>
                      <span className="text-[9px] font-black px-2 py-0.5 bg-primary text-black rounded-lg uppercase tracking-widest truncate max-w-[140px]">{item.productName}</span>
                      <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest ml-auto shrink-0">{item.obs.date || "S/DATA"}</span>
                    </div>
                    <p className="text-sm font-bold text-[var(--text-main)] uppercase leading-snug tracking-tight">{item.obs.text}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {(hasSearched || searchTerm) && matchedObservations.length === 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center justify-center py-16 gap-4 text-center">
            <div className="size-20 bg-slate-100 dark:bg-white/5 rounded-3xl flex items-center justify-center">
              <span className="material-symbols-outlined text-slate-300 dark:text-slate-600 text-4xl">search_off</span>
            </div>
            <h3 className="text-sm font-black text-[var(--text-main)] uppercase tracking-tight">Nenhuma solucao encontrada</h3>
            <p className="text-[10px] font-bold text-slate-400 max-w-xs leading-relaxed uppercase tracking-widest">
              Nenhuma observacao contem o termo pesquisado. Tente palavras diferentes.
            </p>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default FaultLibrary;
