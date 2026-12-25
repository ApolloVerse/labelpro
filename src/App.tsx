import React, { useEffect, useState, lazy } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ProductProvider } from './context/ProductProvider';
import { useProducts } from './hooks/useProducts';

const Home = lazy(() => import('./pages/Home'));
const Form = lazy(() => import('./pages/Form'));
const List = lazy(() => import('./pages/List'));
const Edit = lazy(() => import('./pages/Edit'));
const Settings = lazy(() => import('./pages/Settings'));
const Analyzer = lazy(() => import('./pages/Analyzer'));
const FaultLibrary = lazy(() => import('./pages/FaultLibrary'));
const Knife = lazy(() => import('./pages/Knife'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.body.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function LoadingScreen() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-20 min-h-[60vh] gap-4">
      <span className="material-symbols-outlined animate-spin text-primary text-5xl">sync</span>
      <p className="text-xs font-black text-slate-400 uppercase tracking-widest">Carregando...</p>
    </div>
  );
}

function AppContent() {
  const { loginAsDeveloper, isDeveloper } = useProducts();
  const location = useLocation();
  const [showLoginModal, setShowLoginModal] = useState(() => {
    return !isDeveloper && !sessionStorage.getItem('has_prompted_dev');
  });
  const [passInput, setPassInput] = useState('');

  useEffect(() => {
    if (showLoginModal) {
      sessionStorage.setItem('has_prompted_dev', 'true');
    }
  }, [showLoginModal]);

  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoggingIn(true);
    await loginAsDeveloper(passInput);
    setIsLoggingIn(false);
    setShowLoginModal(false);
  };

  const navItems = [
    { path: '/', label: 'INÍCIO', icon: 'home_app_logo' },
    { path: '/produtos', label: 'PRODUTOS', icon: 'inventory_2' },
    { path: '/novo', label: 'NOVO', icon: 'add', isFab: true },
    { path: '/analisador', label: 'ANÁLISE', icon: 'query_stats' },
    { path: '/biblioteca', label: 'FALHAS', icon: 'menu_book' },
    { path: '/faca', label: 'FACA', icon: 'content_cut' },
    { path: '/ajustes', label: 'AJUSTES', icon: 'settings' }
  ];

  return (
    <div className="min-h-screen bg-[var(--bg-app)] font-sans text-[var(--text-main)] selection:bg-primary/30 selection:text-primary-dark overflow-x-hidden">
      <ScrollToTop />
      
      {/* Login Modal */}
      <AnimatePresence>
        {showLoginModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-black/60 backdrop-blur-md"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="w-full max-w-xs bg-[var(--card-bg)] rounded-[32px] p-8 shadow-2xl border border-[var(--card-border)] flex flex-col items-center gap-6 text-center"
            >
              <div className="bg-primary/10 size-16 rounded-3xl flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-4xl font-bold">lock</span>
              </div>
              <div>
                <h2 className="text-xl font-black text-[var(--text-main)] uppercase tracking-tight">Modo Desenvolvedor</h2>
                <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">Insira a senha para habilitar edições</p>
              </div>
              
              <form onSubmit={handleLogin} className="w-full space-y-4">
                <input 
                  autoFocus
                  type="password"
                  value={passInput}
                  onChange={(e) => setPassInput(e.target.value)}
                  placeholder="SENHA MESTRE"
                  className="w-full bg-[var(--bg-app)] border border-[var(--card-border)] rounded-2xl p-4 text-center font-black text-[var(--text-main)] focus:ring-2 ring-primary/30 outline-none uppercase tracking-widest text-sm"
                />
                
                <div className="flex flex-col gap-2">
                    <button 
                        type="submit"
                        disabled={isLoggingIn}
                        className="w-full bg-primary text-black h-12 rounded-2xl font-black uppercase tracking-widest text-sm hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/20 disabled:opacity-50"
                    >
                        {isLoggingIn ? 'PROCESSANDO...' : 'DESBLOQUEAR'}
                    </button>
                    <button 
                        type="button"
                        onClick={() => setShowLoginModal(false)}
                        className="w-full text-slate-400 font-black uppercase tracking-widest text-[10px] h-10 hover:text-slate-600 transition-colors"
                    >
                        APENAS VISUALIZAR
                    </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Desktop Sidebar (lg+) */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 z-50 bg-[var(--card-bg)] border-r border-[var(--card-border)] p-6 justify-between">
        <div className="space-y-8">
          <Link to="/" className="flex items-center gap-3 group">
            <div className="bg-primary size-11 rounded-2xl flex items-center justify-center shadow-[0_8px_20px_rgba(109,240,22,0.3)] group-hover:scale-105 transition-transform">
              <span className="material-symbols-outlined text-[24px] text-black font-bold">rocket_launch</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-black tracking-[0.2em] uppercase text-slate-400 leading-none">APOLLO</span>
              <span className="text-sm font-black text-[var(--text-main)] mt-1">Gestão Industrial</span>
            </div>
          </Link>

          <nav className="flex flex-col gap-2">
            {navItems.filter(i => !i.isFab).map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center gap-3 px-4 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${
                    isActive
                      ? 'bg-primary/20 text-primary'
                      : 'text-slate-400 hover:bg-primary/5 hover:text-[var(--text-main)]'
                  }`}
                >
                  <span className={`material-symbols-outlined text-[22px] ${isActive ? 'fill-1 text-primary' : ''}`}>
                    {item.icon}
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-4">
          <Link
            to="/novo"
            className="w-full h-12 bg-primary text-black rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(109,240,22,0.3)] hover:brightness-110 active:scale-95 transition-all"
          >
            <span className="material-symbols-outlined text-[20px] font-bold">add</span>
            Novo Produto
          </Link>
          <p className="text-[9px] font-black text-center text-slate-400/70 uppercase tracking-[0.2em]">
            Modo PC • Responsivo
          </p>
        </div>
      </aside>

      <div className="relative flex min-h-screen w-full flex-col max-w-md md:max-w-3xl lg:max-w-none lg:pl-64 mx-auto bg-[var(--bg-app)] shadow-2xl lg:shadow-none overflow-x-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
            className="flex-1 flex flex-col w-full"
          >
            <Routes location={location}>
              <Route path="/" element={<React.Suspense fallback={<LoadingScreen />}><Home /></React.Suspense>} />
              <Route path="/produtos" element={<React.Suspense fallback={<LoadingScreen />}><List /></React.Suspense>} />
              <Route path="/novo" element={<React.Suspense fallback={<LoadingScreen />}><Form /></React.Suspense>} />
              <Route path="/produto/:id" element={<React.Suspense fallback={<LoadingScreen />}><Edit /></React.Suspense>} />
              <Route path="/analisador" element={<React.Suspense fallback={<LoadingScreen />}><Analyzer /></React.Suspense>} />
              <Route path="/biblioteca" element={<React.Suspense fallback={<LoadingScreen />}><FaultLibrary /></React.Suspense>} />
              <Route path="/faca" element={<React.Suspense fallback={<LoadingScreen />}><Knife /></React.Suspense>} />
              <Route path="/ajustes" element={<React.Suspense fallback={<LoadingScreen />}><Settings /></React.Suspense>} />
            </Routes>
          </motion.div>
        </AnimatePresence>

        {/* Bottom Navigation (Mobile / Tablet) */}
        <nav className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pb-safe lg:hidden">
            <div className="relative flex w-full max-w-md md:max-w-3xl items-center justify-around h-20 nav-blur px-2 shadow-[0_-10px_40px_rgba(0,0,0,0.03)] dark:shadow-none">
              {navItems.map((item) => {
                const isActive = location.pathname === item.path;
                
                if (item.isFab) {
                  return (
                    <div key={item.path} className="flex-1 flex justify-center items-center h-full -mt-6">
                        <Link 
                            to={item.path}
                            className={`size-16 rounded-full flex items-center justify-center shadow-[0_12px_24px_rgba(109,240,22,0.4)] border-4 border-[var(--bg-app)] transition-all active:scale-90 bg-primary`}
                        >
                            <span className="material-symbols-outlined text-[32px] text-black font-bold">add</span>
                        </Link>
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    className="flex flex-col items-center justify-center flex-1 h-full gap-1 transition-all active:scale-95 group"
                  >
                    <div className={`size-10 sm:size-12 rounded-2xl flex items-center justify-center transition-all ${
                        isActive ? 'bg-primary/20' : 'bg-transparent hover:bg-primary/5'
                    }`}>
                        <span 
                            className={`material-symbols-outlined text-[22px] sm:text-[24px] transition-all font-medium ${
                                isActive 
                                    ? 'text-primary fill-1' 
                                    : 'text-slate-400 group-hover:text-slate-600 dark:text-slate-500'
                            }`}
                        >
                            {item.icon}
                        </span>
                    </div>
                    <span 
                        className={`text-[8px] font-black tracking-widest uppercase transition-all ${
                            isActive 
                                ? 'text-primary' 
                                : 'text-slate-400 dark:text-slate-500'
                        }`}
                    >
                      {item.label}
                    </span>
                  </Link>
                );
              })}
            </div>
        </nav>
      </div>
    </div>
  );
}

const App = () => (
  <ProductProvider>
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  </ProductProvider>
);

export default App;
