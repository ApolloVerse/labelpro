import React, { useEffect, useState, lazy } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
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
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  useEffect(() => {
    setShowMobileMenu(false);
  }, [location.pathname]);

  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsLoggingIn(true);
    await loginAsDeveloper(passInput);
    setIsLoggingIn(false);
    setShowLoginModal(false);
  };

  const navItems = [
    { path: '/', label: 'INÍCIO', icon: 'home', desc: 'Resumo geral do app' },
    { path: '/produtos', label: 'PRODUTOS', icon: 'grid_view', desc: 'Lista e busca de produtos' },
    { path: '/novo', label: 'NOVO', icon: 'add', isFab: true, desc: 'Cadastrar novo produto' },
    { path: '/analisador', label: 'ANÁLISE', icon: 'bar_chart', desc: 'Gráficos e velocidades' },
    { path: '/biblioteca', label: 'FALHAS', icon: 'handyman', desc: 'Problemas e soluções' },
    { path: '/faca', label: 'FACA', icon: 'content_cut', desc: 'Trocas, medições e histórico' },
    { path: '/ajustes', label: 'AJUSTES', icon: 'tune', desc: 'Tema, backup e admin' }
  ];

  const drawerPaths = ['/biblioteca', '/faca', '/ajustes'];
  const drawerItems = navItems.filter(item => drawerPaths.includes(item.path) && (item.path !== '/faca' || isDeveloper));
  const isDrawerRouteActive = drawerPaths.includes(location.pathname);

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
            <span className="text-lg font-black tracking-[0.18em] uppercase text-[var(--text-main)]">APOLLO</span>
          </Link>

          <nav className="flex flex-col gap-2">
            {(isDeveloper
              ? navItems.filter(i => !i.isFab)
              : navItems.filter(i => i.path === '/')
            ).map((item) => {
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
          {isDeveloper ? (
            <Link
              to="/novo"
              className="w-full h-12 bg-primary text-black rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 shadow-[0_10px_24px_rgba(109,240,22,0.3)] hover:brightness-110 active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[20px] font-bold">add</span>
              Novo Produto
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setShowLoginModal(true)}
              className="w-full h-12 bg-primary/15 border border-primary/40 text-primary rounded-2xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-primary hover:text-black active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[20px] font-bold">lock_open</span>
              Entrar (Admin)
            </button>
          )}
          <p className="text-[9px] font-black text-center text-slate-400/70 uppercase tracking-[0.2em]">
            {isDeveloper ? 'Modo PC • Admin' : 'Somente Consulta'}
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
              <Route path="/produtos" element={isDeveloper ? <React.Suspense fallback={<LoadingScreen />}><List /></React.Suspense> : <Navigate to="/" replace />} />
              <Route path="/novo" element={isDeveloper ? <React.Suspense fallback={<LoadingScreen />}><Form /></React.Suspense> : <Navigate to="/" replace />} />
              <Route path="/produto/:id" element={isDeveloper ? <React.Suspense fallback={<LoadingScreen />}><Edit /></React.Suspense> : <Navigate to="/" replace />} />
              <Route path="/analisador" element={isDeveloper ? <React.Suspense fallback={<LoadingScreen />}><Analyzer /></React.Suspense> : <Navigate to="/" replace />} />
              <Route path="/biblioteca" element={isDeveloper ? <React.Suspense fallback={<LoadingScreen />}><FaultLibrary /></React.Suspense> : <Navigate to="/" replace />} />
              <Route path="/faca" element={isDeveloper ? <React.Suspense fallback={<LoadingScreen />}><Knife /></React.Suspense> : <Navigate to="/" replace />} />
              <Route path="/ajustes" element={isDeveloper ? <React.Suspense fallback={<LoadingScreen />}><Settings /></React.Suspense> : <Navigate to="/" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </motion.div>
        </AnimatePresence>

        {/* Mobile Hamburger Drawer */}
        <AnimatePresence>
          {showMobileMenu && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowMobileMenu(false)}
              className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm lg:hidden flex items-end justify-center"
            >
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', damping: 28, stiffness: 320 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md md:max-w-3xl bg-[var(--card-bg)] border-t border-[var(--card-border)] rounded-t-[28px] p-5 pb-8 shadow-2xl space-y-4"
              >
                <div className="w-10 h-1 rounded-full bg-slate-500/30 mx-auto" />
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-black tracking-[0.2em] uppercase text-primary leading-none">APOLLO</p>
                    <h3 className="text-base font-black text-[var(--text-main)] uppercase mt-0.5">Mais Opções</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowMobileMenu(false)}
                    className="size-9 rounded-xl bg-[var(--bg-app)] border border-[var(--card-border)] flex items-center justify-center text-slate-400 active:scale-95 transition-all"
                    aria-label="Fechar menu"
                  >
                    <span className="material-symbols-outlined text-lg">close</span>
                  </button>
                </div>

                <div className="space-y-2">
                  {drawerItems.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={() => setShowMobileMenu(false)}
                        className={`flex items-center gap-3.5 p-3.5 rounded-2xl border transition-all active:scale-[0.98] ${
                          isActive
                            ? 'bg-primary/15 border-primary/40 text-primary'
                            : 'bg-[var(--bg-app)] border-[var(--card-border)] text-[var(--text-main)] hover:border-primary/30'
                        }`}
                      >
                        <div className={`size-11 rounded-xl flex items-center justify-center shrink-0 ${
                          isActive ? 'bg-primary text-black' : 'bg-primary/10 text-primary'
                        }`}>
                          <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-black uppercase tracking-wider">{item.label}</p>
                          <p className="text-[10px] font-semibold text-slate-400 truncate mt-0.5">{item.desc}</p>
                        </div>
                        <span className="material-symbols-outlined text-slate-400 text-lg">chevron_right</span>
                      </Link>
                    );
                  })}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Bottom Navigation (Mobile / Tablet) */}
        <nav className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pb-safe lg:hidden">
          {!isDeveloper ? (
            <div className="relative grid grid-cols-2 w-full max-w-md md:max-w-3xl items-center h-[72px] nav-blur px-4 border-t border-black/5 dark:border-white/10 shadow-[0_-10px_40px_rgba(0,0,0,0.08)]">
              <Link
                to="/"
                className="flex flex-col items-center justify-center h-full gap-1 transition-all active:scale-95"
              >
                <div className="h-8 w-12 rounded-full flex items-center justify-center bg-primary/20">
                  <span className="material-symbols-outlined text-[22px] text-primary fill-1">home</span>
                </div>
                <span className="text-[9px] font-black tracking-wider uppercase text-primary">Início</span>
              </Link>
              <button
                type="button"
                onClick={() => setShowLoginModal(true)}
                className="flex flex-col items-center justify-center h-full gap-1 transition-all active:scale-95"
              >
                <div className="h-8 w-12 rounded-full flex items-center justify-center bg-transparent">
                  <span className="material-symbols-outlined text-[22px] text-slate-400 dark:text-slate-500">lock_open</span>
                </div>
                <span className="text-[9px] font-black tracking-wider uppercase text-slate-400 dark:text-slate-500">Entrar</span>
              </button>
            </div>
          ) : (
          <div className="relative grid grid-cols-5 w-full max-w-md md:max-w-3xl items-center h-[72px] nav-blur px-2 border-t border-black/5 dark:border-white/10 shadow-[0_-10px_40px_rgba(0,0,0,0.08)]">
            {[
              { path: '/', label: 'Início', icon: 'home' },
              { path: '/produtos', label: 'Produtos', icon: 'grid_view' },
            ].map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className="flex flex-col items-center justify-center h-full gap-1 transition-all active:scale-95"
                >
                  <div className={`h-8 w-12 rounded-full flex items-center justify-center transition-all ${
                    isActive ? 'bg-primary/20' : 'bg-transparent'
                  }`}>
                    <span className={`material-symbols-outlined text-[22px] transition-all ${
                      isActive ? 'text-primary fill-1' : 'text-slate-400 dark:text-slate-500'
                    }`}>
                      {item.icon}
                    </span>
                  </div>
                  <span className={`text-[9px] font-black tracking-wider uppercase ${
                    isActive ? 'text-primary' : 'text-slate-400 dark:text-slate-500'
                  }`}>
                    {item.label}
                  </span>
                </Link>
              );
            })}

            {/* Centered Add Button */}
            <div className="flex flex-col items-center justify-center h-full">
              <Link
                to="/novo"
                className="size-12 rounded-2xl flex items-center justify-center bg-primary text-black shadow-[0_6px_18px_rgba(109,240,22,0.35)] active:scale-90 transition-all"
                aria-label="Novo Produto"
              >
                <span className="material-symbols-outlined text-[28px] font-bold">add</span>
              </Link>
            </div>

            {/* Análise */}
            {(() => {
              const isActive = location.pathname === '/analisador';
              return (
                <Link
                  to="/analisador"
                  className="flex flex-col items-center justify-center h-full gap-1 transition-all active:scale-95"
                >
                  <div className={`h-8 w-12 rounded-full flex items-center justify-center transition-all ${
                    isActive ? 'bg-primary/20' : 'bg-transparent'
                  }`}>
                    <span className={`material-symbols-outlined text-[22px] transition-all ${
                      isActive ? 'text-primary fill-1' : 'text-slate-400 dark:text-slate-500'
                    }`}>
                      bar_chart
                    </span>
                  </div>
                  <span className={`text-[9px] font-black tracking-wider uppercase ${
                    isActive ? 'text-primary' : 'text-slate-400 dark:text-slate-500'
                  }`}>
                    Análise
                  </span>
                </Link>
              );
            })()}

            {/* Menu Hamburguer */}
            <button
              type="button"
              onClick={() => setShowMobileMenu(prev => !prev)}
              className="flex flex-col items-center justify-center h-full gap-1 transition-all active:scale-95 relative"
              aria-label="Abrir menu"
            >
              <div className={`relative h-8 w-12 rounded-full flex items-center justify-center transition-all ${
                showMobileMenu || isDrawerRouteActive ? 'bg-primary/20' : 'bg-transparent'
              }`}>
                <span className={`material-symbols-outlined text-[22px] transition-all ${
                  showMobileMenu || isDrawerRouteActive ? 'text-primary' : 'text-slate-400 dark:text-slate-500'
                }`}>
                  {showMobileMenu ? 'close' : 'menu'}
                </span>
                {isDrawerRouteActive && !showMobileMenu && (
                  <span className="absolute top-1 right-2.5 size-2 rounded-full bg-primary" />
                )}
              </div>
              <span className={`text-[9px] font-black tracking-wider uppercase ${
                showMobileMenu || isDrawerRouteActive ? 'text-primary' : 'text-slate-400 dark:text-slate-500'
              }`}>
                Menu
              </span>
            </button>
          </div>
          )}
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
