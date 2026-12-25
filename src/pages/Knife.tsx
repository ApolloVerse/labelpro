import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';

const Knife = () => {
  const navigate = useNavigate();

  return (
    <div className="flex-1 max-w-2xl lg:max-w-5xl mx-auto w-full pb-32 lg:pb-12 px-4 lg:px-8">
      <header className="sticky top-0 z-40 bg-[var(--bg-app)]/95 backdrop-blur-md py-4 mb-6">
        <div className="flex items-center justify-between">
          <button
            onClick={() => navigate('/')}
            className="size-11 flex items-center justify-center rounded-2xl bg-[var(--card-bg)] shadow-premium border border-[var(--card-border)] active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[var(--text-main)]">arrow_back</span>
          </button>
          <div className="flex flex-col items-center">
            <p className="text-[10px] font-black tracking-[0.2em] uppercase text-slate-400 leading-none">
              APOLLO INTELLIGENCE
            </p>
            <h1 className="text-xl font-black text-[var(--text-main)] mt-0.5 uppercase">Faca</h1>
          </div>
          <div className="size-11 bg-primary/20 rounded-2xl flex items-center justify-center">
            <span className="material-symbols-outlined text-primary">content_cut</span>
          </div>
        </div>
      </header>

      <main>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="card-premium p-8 md:p-12 flex flex-col items-center justify-center text-center gap-4"
        >
          <div className="size-20 bg-primary/15 rounded-3xl flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-4xl">content_cut</span>
          </div>
          <h2 className="text-lg font-black text-[var(--text-main)] uppercase tracking-tight">
            Módulo de Faca
          </h2>
          <p className="text-xs font-bold text-slate-400 max-w-sm leading-relaxed uppercase tracking-wider">
            Área reservada para ajustes, medições e histórico da faca de corte.
          </p>
        </motion.div>
      </main>
    </div>
  );
};

export default Knife;
