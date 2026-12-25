import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import type { Observation } from "../types";
import { useProducts } from "../hooks/useProducts";

const normalizeText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const RELATED_GROUPS: string[][] = [
  ["enroscamento", "enroscamentos", "enroscando", "enroscar", "enroscou", "enrosca"],
  ["angulo", "angulos", "parafuso", "parafusos", "diagonal", "vertical", "horizontal"],
  ["dobrando", "dobrar", "dobrada", "dobradas", "dobramento", "dobra"],
  ["amassada", "amassadas", "amassando", "amassar"],
  ["correia", "correias", "frouxa", "frouxas", "esticado", "esticar"],
  ["bobina", "bobinas", "segregada", "segregadas"],
  ["folha", "folhas"],
  ["calco", "calcos", "causo"],
  ["soprador", "abaixador", "levantador", "barra de ar", "vacuo"],
  ["estatica", "grudando"],
  ["ruga", "rugas"],
  ["encanoando", "encanoar"],
  ["faca", "faca rotativa"],
  ["roldana", "guia"],
  ["acrilico", "rolo do acrilico"],
];

const CATEGORIES = [
  { label: "ENROSCAMENTO",      icon: "warning",                 keywords: ["ENROSCAMENTO", "ENROSCAMENTOS", "ENROSCANDO", "ENROSCAR", "ENROSCOU"] },
  { label: "ALINHADOR",         icon: "align_horizontal_center", keywords: ["ALINHADOR", "ALINHAMENTO", "ANGULO", "PARAFUSO", "PARAFUSOS", "DIAGONAL", "VERTICAL", "HORIZONTAL", "LATERAL", "ROLDANA", "GUIA"] },
  { label: "FACA",              icon: "content_cut",             keywords: ["FACA", "CORTE", "FACA ROTATIVA", "BARRA DE AR", "TOQUE", "PERIMETRO", "PELOS"] },
  { label: "CORREIAS",          icon: "settings_ethernet",       keywords: ["CORREIA", "CORREIAS", "LENTAS", "FROUXAS", "ESTICADO", "ESTICAR", "CHAPA DE VACUO"] },
  { label: "ACRÍLICO",          icon: "view_agenda",             keywords: ["ACRILICO", "ROLO DO ACRILICO", "ROLO"] },
  { label: "SOPRADOR / AR",     icon: "air",                     keywords: ["SOPRADOR", "ABAIXADOR", "LEVANTADOR", "BARRA DE AR", "VACUO", "MANCAL"] },
  { label: "OVERLAP",           icon: "tune",                    keywords: ["OVERLAP"] },
  { label: "FOLHADEIRA",        icon: "layers",                  keywords: ["FOLHADEIRA", "FOLHA", "FOLHAS", "DOBRANDO", "DOBRAMENTO", "DOBRAR", "DOBRADAS", "AMASSADAS", "ENCANOANDO", "MESA"] },
  { label: "ELEVADOR",          icon: "elevator",                keywords: ["ELEVADOR", "LEVANTAMENTO", "ROLO AUXILIAR", "AUXILIAR", "DESNIVELADO", "CALCO", "CALCOS", "CAUSO", "PILHA"] },
  { label: "DESBOBINADOR",      icon: "rotate_right",            keywords: ["DESBOBINADOR", "BOBINA", "BOBINAS", "DESENROLADOR", "FREIO", "DESCANSO", "UMIDADE", "SEGREGADA", "SEGREGADAS"] },
  { label: "CHAGRIM",           icon: "texture",                 keywords: ["CHAGRIM", "VERNIZ", "LIMPANDO"] },
  { label: "SENSOR / FREIO",    icon: "sensors",                 keywords: ["SENSOR", "FREIO", "NUMERADOR"] },
  { label: "ROTOMEC / CERUTTI", icon: "precision_manufacturing", keywords: ["ROTOMEC", "CERUTTI", "ROLDANA", "GUIA"] },
  { label: "VELOCIDADE",        icon: "speed",                   keywords: ["VELOCIDADE", "RODANDO", "DEVAGAR", "RAPIDO", "INSTABILIDADE", "NOMINAL"] },
  { label: "PAPEL",             icon: "description",             keywords: ["PAPEL", "RUGAS", "MATERIAL", "DEFEITOS", "ESTATICA", "GRUDANDO", "UMIDADE", "DESCANSO"] },
];

const FaultLibrary = () => {
  const { products, isLoading, isDeveloper, loginAsDeveloper } = useProducts();
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  
  const [passInput, setPassInput] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setLoginError(false);
    const success = await loginAsDeveloper(passInput);
    if (!success) {
      setLoginError(true);
      setTimeout(() => setLoginError(false), 3000);
    }
    setIsLoggingIn(false);
  };

  // Build the effective search keywords combining category + typed term (accent-insensitive + synonyms)
  const effectiveTerms = useMemo(() => {
    const termSet = new Set<string>();
    if (activeCategory) {
      const cat = CATEGORIES.find(c => c.label === activeCategory);
      if (cat) cat.keywords.forEach(k => termSet.add(normalizeText(k)));
    }
    if (searchTerm.trim()) {
      const normalizedQuery = normalizeText(searchTerm.trim());
      termSet.add(normalizedQuery);
      const queryWords = normalizedQuery.split(/\s+/).filter(Boolean);
      for (const word of queryWords) {
        termSet.add(word);
        for (const group of RELATED_GROUPS) {
          if (group.some(g => g === word || (word.length >= 4 && g.includes(word)))) {
            group.forEach(g => termSet.add(g));
          }
        }
      }
    }
    return Array.from(termSet);
  }, [activeCategory, searchTerm]);

  const matchedObservations = useMemo(() => {
    if (effectiveTerms.length === 0) return [];
    const results: { productName: string; productId: string; obs: Observation; matchedTerms: string[] }[] = [];

    products.forEach(p => {
      (p.observations || []).forEach(o => {
        const text = normalizeText(o.text || "");
        const matched = effectiveTerms.filter(t => text.includes(t));
        if (matched.length > 0) {
          results.push({ productName: p.name || "SEM NOME", productId: p.id, obs: o, matchedTerms: matched });
        }
      });
    });

    // Sort by relevance (number of matches) then by timestamp
    return results
      .sort((a, b) => b.matchedTerms.length - a.matchedTerms.length || b.obs.timestamp - a.obs.timestamp);
  }, [products, effectiveTerms]);

  const handleCategoryClick = (label: string) => {
    if (activeCategory === label) {
      setActiveCategory(null);
    } else {
      setActiveCategory(label);
    }
    setHasSearched(true);
  };

  const handleSearch = () => setHasSearched(true);
  const handleClear = () => { setSearchTerm(""); setActiveCategory(null); setHasSearched(false); };

  const isSearching = hasSearched || activeCategory !== null || searchTerm.trim().length > 0;

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center p-20 min-h-screen gap-4">
        <span className="material-symbols-outlined text-primary text-6xl" style={{ animation: "spin 1s linear infinite" }}>menu_book</span>
        <p className="font-black text-slate-500 uppercase tracking-widest">Carregando Biblioteca...</p>
      </div>
    );
  }

  if (!isDeveloper) {
    return (
      <div className="flex-1 max-w-2xl mx-auto w-full pb-32 px-4 flex flex-col items-center justify-center min-h-[80vh]">
        <motion.div 
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-full max-w-xs bg-[var(--card-bg)] rounded-[32px] p-8 shadow-2xl border border-[var(--card-border)] flex flex-col items-center gap-6 text-center"
        >
          <div className="bg-red-500/10 size-16 rounded-3xl flex items-center justify-center text-red-500">
            <span className="material-symbols-outlined text-4xl font-bold">lock</span>
          </div>
          <div>
            <h2 className="text-xl font-black text-[var(--text-main)] uppercase tracking-tight">Acesso Restrito</h2>
            <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">Insira a senha de administrador para acessar as falhas</p>
          </div>
          
          <form onSubmit={handleLogin} className="w-full space-y-4">
            <input 
              autoFocus
              type="password"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="SENHA ADMINISTRADOR"
              className={`w-full bg-[var(--bg-app)] border ${loginError ? 'border-red-500/50' : 'border-[var(--card-border)]'} rounded-2xl p-4 text-center font-black text-[var(--text-main)] focus:ring-2 ring-primary/30 outline-none uppercase tracking-widest text-sm transition-colors`}
            />
            {loginError && <p className="text-[10px] text-red-500 font-bold uppercase tracking-wider">Senha Incorreta</p>}
            
            <div className="flex flex-col gap-2">
                <button 
                    type="submit"
                    disabled={isLoggingIn || !passInput}
                    className="w-full bg-primary text-black h-12 rounded-2xl font-black uppercase tracking-widest text-sm hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/20 disabled:opacity-50"
                >
                    {isLoggingIn ? 'VERIFICANDO...' : 'DESBLOQUEAR'}
                </button>
                <button 
                    type="button"
                    onClick={() => navigate("/")}
                    className="w-full text-slate-400 font-black uppercase tracking-widest text-[10px] h-10 hover:text-slate-600 transition-colors mt-2"
                >
                    VOLTAR AO INÍCIO
                </button>
            </div>
          </form>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="flex-1 max-w-2xl mx-auto w-full pb-32 px-4">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-[var(--bg-app)]/95 backdrop-blur-md py-4 mb-4">
        <div className="flex items-center justify-between mb-4">
          <button onClick={() => navigate("/")} className="size-11 flex items-center justify-center rounded-2xl bg-[var(--card-bg)] shadow-premium border border-[var(--card-border)] active:scale-95 transition-all">
            <span className="material-symbols-outlined text-[var(--text-main)]">arrow_back</span>
          </button>
          <div className="flex flex-col items-center">
            <p className="text-[10px] font-black tracking-[0.2em] uppercase text-slate-400 leading-none">APOLLO INTELLIGENCE</p>
            <h1 className="text-xl font-black text-[var(--text-main)] mt-0.5">Biblioteca de Falhas</h1>
          </div>
          <div className="size-11 bg-primary/20 rounded-2xl flex items-center justify-center">
            <span className="material-symbols-outlined text-primary">menu_book</span>
          </div>
        </div>

        {/* Search bar */}
        <div className="flex gap-2">
          <div className="flex flex-1 bg-[var(--card-bg)] border border-[var(--card-border)] rounded-2xl overflow-hidden focus-within:border-primary/50 transition-all">
            <div className="flex items-center pl-3 pr-2 text-primary">
              <span className="material-symbols-outlined text-xl">search</span>
            </div>
            <input
              type="text"
              placeholder="Busca livre..."
              className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-3 text-[var(--text-main)] placeholder:text-slate-400 font-bold uppercase"
              value={searchTerm}
              onChange={(e) => { setSearchTerm(e.target.value.toUpperCase()); setHasSearched(false); }}
              onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
            />
            {(searchTerm || activeCategory) && (
              <button onClick={handleClear} className="pr-3 text-slate-400 hover:text-primary transition-colors">
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            )}
          </div>
          <button
            onClick={handleSearch}
            disabled={!searchTerm.trim() && !activeCategory}
            className="h-12 px-4 bg-primary text-black font-black rounded-2xl shadow-lg shadow-primary/20 hover:brightness-110 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1"
          >
            <span className="material-symbols-outlined text-lg">troubleshoot</span>
          </button>
        </div>

        {/* Category pills */}
        <div className="mt-3 flex flex-wrap gap-2">
          {CATEGORIES.map(cat => (
            <button
              key={cat.label}
              onClick={() => handleCategoryClick(cat.label)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all border ${
                activeCategory === cat.label
                  ? "bg-primary text-black border-primary shadow-lg shadow-primary/20"
                  : "bg-[var(--card-bg)] border-[var(--card-border)] text-slate-400 hover:border-primary/40 hover:text-primary"
              }`}
            >
              <span className="material-symbols-outlined text-sm">{cat.icon}</span>
              {cat.label}
            </button>
          ))}
        </div>
      </header>

      <main className="space-y-4">
        {/* Empty state */}
        {!isSearching && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center py-16 gap-4 text-center">
            <div className="size-24 bg-primary/10 rounded-3xl flex items-center justify-center">
              <span className="material-symbols-outlined text-primary text-5xl">menu_book</span>
            </div>
            <h2 className="text-lg font-black text-[var(--text-main)] uppercase">Base de Conhecimento</h2>
            <p className="text-[10px] font-bold text-slate-400 max-w-xs leading-relaxed uppercase tracking-widest">
              Busque por termos como ENROSCAMENTO, ANGULO, CORREIAS, ACRILICO, SOPRADOR ou OVERLAP para encontrar resolucoes registradas.
            </p>
          </motion.div>
        )}

        {/* Results */}
        <AnimatePresence>
          {isSearching && matchedObservations.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-black text-primary uppercase tracking-tight flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm">check_circle</span>
                  {matchedObservations.length} SOLUCOES
                </p>
                <div className="flex items-center gap-1 flex-wrap justify-end">
                  {activeCategory && (
                    <span className="text-[9px] font-black px-2 py-0.5 bg-primary/20 text-primary rounded-md uppercase">{activeCategory}</span>
                  )}
                  {searchTerm && (
                    <span className="text-[9px] font-black px-2 py-0.5 bg-[var(--card-bg)] text-slate-400 rounded-md uppercase border border-[var(--card-border)]">"{searchTerm}"</span>
                  )}
                </div>
              </div>

              <div className="space-y-3">
                {matchedObservations.map((item, idx) => (
                  <motion.div
                    key={`${item.productId}-${idx}`}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.03 }}
                    className="p-4 bg-[var(--card-bg)] rounded-2xl border border-[var(--card-border)] hover:border-primary/30 transition-all"
                  >
                    <div className="flex items-center gap-2 mb-2.5">
                      <span className="size-6 bg-primary/15 rounded-lg flex items-center justify-center shrink-0">
                        <span className="text-[10px] font-black text-primary">#{idx + 1}</span>
                      </span>
                      <span className="text-[9px] font-black px-2 py-0.5 bg-primary text-black rounded-lg uppercase tracking-widest truncate max-w-[130px]">{item.productName}</span>
                      {item.matchedTerms.length > 1 && (
                        <span className="text-[8px] font-black px-1.5 py-0.5 bg-primary/20 text-primary rounded uppercase">{item.matchedTerms.length} MATCHES</span>
                      )}
                      <span className="text-[8px] font-bold text-slate-400 ml-auto shrink-0">{item.obs.date || "S/DATA"}</span>
                    </div>
                    <p className="text-sm font-bold text-[var(--text-main)] uppercase leading-snug">{item.obs.text}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* No results */}
        {isSearching && matchedObservations.length === 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center py-16 gap-4 text-center">
            <div className="size-20 bg-slate-100 dark:bg-white/5 rounded-3xl flex items-center justify-center">
              <span className="material-symbols-outlined text-slate-300 dark:text-slate-600 text-4xl">search_off</span>
            </div>
            <h3 className="text-sm font-black text-[var(--text-main)] uppercase">Nenhuma solucao encontrada</h3>
            <p className="text-[10px] font-bold text-slate-400 max-w-xs leading-relaxed uppercase tracking-widest">
              Nenhuma observacao encontrada para os filtros aplicados. Tente outros termos ou categorias.
            </p>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default FaultLibrary;
