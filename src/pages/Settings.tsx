import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useProducts } from '../hooks/useProducts';
import type { Product, Observation } from '../types';
import { motion, AnimatePresence } from 'framer-motion';

const Settings = () => {
   const { products, importProducts, clearProducts, updateProduct, isOnline, theme, setTheme, isDeveloper, logoutDeveloper } = useProducts();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isOptimizing, setIsOptimizing] = useState(false);

  const handleDownloadBackup = () => {
    // Standardized JSON Format for portability and universal use
    const exportData = products.map((p, index) => ({
      name: p.name,
      speed: p.speed,
      repetition: p.repetition,
      perimeter: p.perimeter,
      cut: p.cut,
      chagrim: p.chagrim,
      paperType: p.paperType,
      observations: p.observations,
      image: p.image, // Base64 optimization is already done in v1.8.1
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
      // We include ID for internal consistency but it's not strictly required for external apps
      id: p.id,
      sequence: index
    }));

    const dataStr = JSON.stringify(exportData, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = `apollo-v2.4.29-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleUploadBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        
        const resolveField = (obj: Record<string, unknown>, keys: string[]): unknown => {
          for (const key of keys) {
            if (obj[key] !== undefined) return obj[key];
            const lowerKey = key.toLowerCase();
            const foundKey = Object.keys(obj).find(k => k.toLowerCase() === lowerKey);
            if (foundKey) return obj[foundKey];
          }
          return undefined;
        };

        const mapToProduct = (item: Record<string, unknown>, nameFallback?: string): Product => {
          const name = (resolveField(item, ["name", "produto", "title", "item", "label"]) as string) || nameFallback || "Produto Sem Nome";
          const speed = (resolveField(item, ["speed", "velocidade", "vel"]) as string) || "";
          const repetition = (resolveField(item, ["repetition", "repeticao", "rep"]) as string) || "";
          const perimeter = (resolveField(item, ["perimeter", "perimetro", "perim"]) as string) || "";
          const cut = (resolveField(item, ["cut", "corte"]) as string) || "";
          const chagrim = ((resolveField(item, ["chagrim", "chag"]) as string) || "").toUpperCase();
          const image = (resolveField(item, ["image", "imagem", "img", "photo", "picture"]) as string) || "";
          const paperType = (resolveField(item, ["paperType", "tipoPapel", "papel", "material"]) as string) || "";
          const obs = resolveField(item, ["observations", "observacoes", "obs", "comentarios", "notes"]);
          const observations = Array.isArray(obs)
            ? obs.map((o: unknown) => typeof o === 'string' ? { id: crypto.randomUUID(), text: o.toUpperCase(), timestamp: Date.now(), date: new Date().toLocaleDateString('pt-BR') } : o as Observation)
            : (typeof obs === "string" ? [{ id: crypto.randomUUID(), text: obs.toUpperCase(), timestamp: Date.now(), date: new Date().toLocaleDateString('pt-BR') } as Observation] : []);

          let createdAt = Date.now();
          const timestamp = resolveField(item, ["createdAt", "timestamp", "data"]);

          if (typeof timestamp === "number") {
             createdAt = timestamp;
          } else if (typeof timestamp === "string") {
            const parts = timestamp.split(', ');
            if (parts.length === 2) {
              const [datePart, timePart] = parts;
              const dateParts = datePart.split('/');
              if (dateParts.length === 3) {
                const [day, month, year] = dateParts;
                const parsedDate = new Date(`${year}-${month}-${day}T${timePart}`);
                if (!isNaN(parsedDate.getTime())) createdAt = parsedDate.getTime();
              }
            } else {
              const parsedDate = new Date(timestamp);
              if (!isNaN(parsedDate.getTime())) createdAt = parsedDate.getTime();
            }
          }

          let updatedAt = createdAt;
          const updatedTs = resolveField(item, ["updatedAt", "lastModified", "atualizado"]);
          if (typeof updatedTs === "number") {
             updatedAt = updatedTs;
          } else if (typeof updatedTs === "string") {
             const parsedDate = new Date(updatedTs);
             if (!isNaN(parsedDate.getTime())) updatedAt = parsedDate.getTime();
          }

          return {
            id: (resolveField(item, ["id", "_id", "uuid"]) as string) || crypto.randomUUID(),
            name, speed, repetition, perimeter, cut, chagrim, image, paperType, observations, createdAt,
            updatedAt
          };
        };

        let productsToImport: Product[] = [];
        if (Array.isArray(json)) {
          productsToImport = json.map(item => mapToProduct(item));
        } else if (typeof json === 'object' && json !== null) {
          const keys = Object.keys(json);
          const looksLikeSingleProduct = resolveField(json, ["name", "produto", "id"]) !== undefined;
          if (looksLikeSingleProduct) {
             productsToImport = [mapToProduct(json)];
          } else {
            productsToImport = keys.map(key => mapToProduct(json[key], key));
          }
        }

        // PRESERVE EXACT SEQUENCE OF THE BACKUP
        // To guarantee the imported sequence is kept, we slightly adjust updatedAt
        // by subtracting the index (in milliseconds). This breaks any ties and ensures 
        // the original array order is exactly reproduced by sortByDate.
        if (productsToImport.length > 0) {
          productsToImport = productsToImport.map((p, idx) => ({
            ...p,
            updatedAt: (p.updatedAt || Date.now()) - idx
          }));
          await importProducts(productsToImport);
          setTimeout(() => {
            setIsUploading(false);
            alert(`Sincronização concluída! ${productsToImport.length} registros processados.`);
          }, 800);
        } else {
          setIsUploading(false);
          alert('O arquivo JSON não possui um formato reconhecido.');
        }
      } catch (err) {
        setIsUploading(false);
        alert('Erro ao processar o arquivo JSON.');
        console.error(err);
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleOptimizeImages = async () => {
    if (window.confirm('Isso irá reduzir o tamanho de todas as imagens já salvas para economizar espaço e carregar o app mais rápido. Deseja continuar?')) {
      setIsOptimizing(true);
      try {
        const { compressImage } = await import('../lib/imageUtils');
        let count = 0;
        for (const p of products) {
          if (p.image && p.image.length > 50000) {
            try {
              const res = await fetch(p.image);
              const blob = await res.blob();
              const file = new File([blob], "image.webp", { type: "image/webp" });
              const lightImage = await compressImage(file);
              await updateProduct(p.id, { image: lightImage });
              count++;
            } catch (e) { console.error('Error optimizing image', e); }
          }
        }
        alert(`${count} imagens foram otimizadas com sucesso!`);
      } finally {
        setIsOptimizing(false);
      }
    }
  };

  return (
    <>
      <AnimatePresence>
        {(isUploading || isOptimizing) && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm p-6 text-center"
          >
            <div className="bg-white dark:bg-background-dark p-8 rounded-3xl shadow-2xl flex flex-col items-center gap-4">
              <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} className="size-12 border-4 border-primary/20 border-t-primary rounded-full" />
              <div>
                <p className="text-lg font-bold text-slate-900 dark:text-slate-100">{isUploading ? 'Restaurando Dados' : 'Otimizando Banco'}</p>
                <p className="text-sm text-slate-500">Por favor, aguarde...</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <header className="sticky top-0 z-40 bg-[var(--bg-app)]/80 backdrop-blur-md border-b border-black/5 dark:border-white/5">
        <div className="flex items-center p-6 justify-between max-w-md md:max-w-3xl lg:max-w-4xl mx-auto w-full">
          <Link to="/" className="text-[var(--text-main)] flex size-11 shrink-0 items-center justify-center cursor-pointer bg-[var(--card-bg)] rounded-2xl shadow-sm border border-[var(--card-border)] active:scale-95 transition-all">
            <span className="material-symbols-outlined">arrow_back</span>
          </Link>
          <div className="flex flex-col items-center">
             <h1 className="text-[10px] font-black tracking-[0.2em] uppercase text-primary leading-none">CONFIGURAÇÕES</h1>
             <h2 className="text-xl font-black text-[var(--text-main)] mt-1">Preferências App</h2>
          </div>
          <div className="size-11 flex items-center justify-center bg-primary/20 rounded-2xl">
              <span className="material-symbols-outlined text-primary font-bold">settings</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-md md:max-w-3xl lg:max-w-4xl mx-auto w-full p-6 pb-32 lg:pb-12 space-y-10">
        <section className="space-y-4">
          <div className="flex items-center gap-3">
             <div className="bg-primary size-8 rounded-lg flex items-center justify-center">
                <span className="material-symbols-outlined text-black text-lg font-bold">cloud_sync</span>
             </div>
             <h3 className="text-[14px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Nuvem & Sincronização</h3>
          </div>

          <div className="space-y-4">
            <div className="w-full flex items-center justify-between p-5 bg-[var(--card-bg)] rounded-[28px] shadow-premium border border-[var(--card-border)]">
              <div className="flex items-center gap-4">
                <div className="bg-primary/10 size-14 rounded-2xl flex items-center justify-center text-primary">
                  <span className="material-symbols-outlined text-3xl">{theme === 'dark' ? 'dark_mode' : 'light_mode'}</span>
                </div>
                <div className="text-left">
                  <p className="font-black text-[var(--text-main)] uppercase tracking-tight">Aparência do App</p>
                  <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-tighter">Escolha o tema visual</p>
                </div>
              </div>
              <div className="flex bg-slate-100 dark:bg-black/40 p-1 rounded-xl shadow-inner border border-black/5 dark:border-white/5">
                <button 
                  onClick={() => setTheme('light')}
                  className={`text-[9px] font-black px-3 py-2 rounded-lg transition-all ${theme === 'light' ? 'bg-primary text-black shadow-lg shadow-primary/20' : 'text-slate-500 dark:text-slate-400'}`}
                >
                  CLARO
                </button>
                <button 
                  onClick={() => setTheme('dark')}
                  className={`text-[9px] font-black px-3 py-2 rounded-lg transition-all ${theme === 'dark' ? 'bg-primary text-black shadow-lg shadow-primary/20' : 'text-slate-500 dark:text-slate-400'}`}
                >
                  ESCURO
                </button>
              </div>
            </div>
            {isDeveloper && (
              <>
                <button onClick={handleDownloadBackup} className="w-full flex items-center justify-between p-5 bg-[var(--card-bg)] rounded-[28px] shadow-premium border border-[var(--card-border)] active:scale-[0.98] transition-all group">
                  <div className="flex items-center gap-4">
                    <div className="bg-primary/10 size-14 rounded-2xl flex items-center justify-center text-primary group-hover:bg-primary/20 transition-all">
                      <span className="material-symbols-outlined text-3xl">download</span>
                    </div>
                    <div className="text-left">
                      <p className="font-black text-[var(--text-main)] uppercase tracking-tight">Exportar Backup</p>
                      <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-tighter">Salvar registros em JSON</p>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-slate-300 dark:text-slate-600 group-hover:text-primary transition-colors">chevron_right</span>
                </button>

                <button onClick={() => fileInputRef.current?.click()} className="w-full flex items-center justify-between p-5 bg-[var(--card-bg)] rounded-[28px] shadow-premium border border-[var(--card-border)] active:scale-[0.98] transition-all group">
                  <div className="flex items-center gap-4">
                    <div className="bg-primary/10 size-14 rounded-2xl flex items-center justify-center text-primary group-hover:bg-primary/20 transition-all">
                      <span className="material-symbols-outlined text-3xl">upload</span>
                    </div>
                    <div className="text-left">
                      <p className="font-black text-[var(--text-main)] uppercase tracking-tight">Restaurar Nuvem</p>
                      <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-tighter">Carregar registros do arquivo</p>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-slate-300 dark:text-slate-600 group-hover:text-primary transition-colors">chevron_right</span>
                  <input type="file" accept=".json,application/json,text/plain" ref={fileInputRef} onChange={handleUploadBackup} className="hidden" />
                </button>

                <button 
                  onClick={async () => {
                    setIsUploading(true);
                    try {
                      // @ts-ignore
                      const res = await productsContext?.syncPendingImages?.();
                      alert(`Sincronização concluída! Sucesso: ${res?.success || 0}, Falhas: ${res?.failed || 0}`);
                    } catch (e) {
                      alert('Erro ao sincronizar imagens pendentes.');
                    } finally {
                      setIsUploading(false);
                    }
                  }} 
                  className="w-full flex items-center justify-between p-5 bg-[var(--card-bg)] rounded-[28px] shadow-premium border border-[var(--card-border)] active:scale-[0.98] transition-all group"
                >
                  <div className="flex items-center gap-4">
                    <div className="bg-primary/10 size-14 rounded-2xl flex items-center justify-center text-primary group-hover:bg-primary/20 transition-all">
                      <span className="material-symbols-outlined text-3xl">cloud_upload</span>
                    </div>
                    <div className="text-left">
                      <p className="font-black text-[var(--text-main)] uppercase tracking-tight">Sincronizar Imagens</p>
                      <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-tighter">Enviar fotos pendentes p/ nuvem</p>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-slate-300 dark:text-slate-600 group-hover:text-primary transition-colors">chevron_right</span>
                </button>

                <button onClick={handleOptimizeImages} className="w-full flex items-center justify-between p-5 bg-[var(--card-bg)] rounded-[28px] shadow-premium border border-[var(--card-border)] active:scale-[0.98] transition-all group">
                  <div className="flex items-center gap-4">
                    <div className="bg-primary/10 size-14 rounded-2xl flex items-center justify-center text-primary group-hover:bg-primary/20 transition-all">
                      <span className="material-symbols-outlined text-3xl">auto_fix_high</span>
                    </div>
                    <div className="text-left">
                      <p className="font-black text-[var(--text-main)] uppercase tracking-tight">Otimizar Pesos</p>
                      <p className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-tighter">Comprimir imagens do banco</p>
                    </div>
                  </div>
                  <span className="material-symbols-outlined text-slate-300 dark:text-slate-600 group-hover:text-primary transition-colors">chevron_right</span>
                </button>
              </>
            )}
          </div>
        </section>

        {isDeveloper && (
          <section className="space-y-4">
            <div className="flex items-center gap-3">
               <div className="bg-red-500 size-8 rounded-lg flex items-center justify-center">
                  <span className="material-symbols-outlined text-white text-lg font-bold">priority_high</span>
               </div>
               <h3 className="text-[14px] font-black text-red-500/60 uppercase tracking-widest">Zona Crítica</h3>
            </div>
            
            <button
              onClick={async () => {
                await logoutDeveloper();
              }}
              className="w-full flex items-center justify-center gap-3 p-4 bg-[var(--card-bg)] border border-[var(--card-border)] text-[var(--text-main)] rounded-[24px] font-black uppercase tracking-widest text-xs hover:border-primary hover:text-primary transition-all active:scale-95"
            >
              <span className="material-symbols-outlined">logout</span>
              Sair do Modo Administrador
            </button>

            <button 
              onClick={async () => {
                const confirm1 = window.confirm('TEM CERTEZA? Isso deletará todos os registros salvos na nuvem e localmente.');
                if (confirm1) {
                  const confirm2 = window.prompt('Para confirmar a exclusão TOTAL, digite "LIMPAR" abaixo:');
                  if (confirm2 === 'LIMPAR') {
                    await clearProducts();
                    alert('Protocolo de limpeza concluído. Todos os dados foram removidos.');
                  }
                }
              }}
              className="w-full flex items-center justify-center gap-3 p-6 bg-red-500 text-white rounded-[28px] font-black uppercase tracking-widest hover:bg-red-600 transition-all active:scale-95 shadow-lg shadow-red-500/20"
            >
              <span className="material-symbols-outlined">delete_forever</span>
              Limpar Banco de Dados
            </button>
          </section>
        )}

        <div className="pb-8 flex flex-col items-center gap-2">
          <div className="flex items-center gap-1.5 opacity-40">
            <div className={`size-1.5 rounded-full ${isOnline ? 'bg-primary' : 'bg-red-500'}`} />
            <span className="text-[7px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">
              {isOnline ? 'Nuvem Sincronizada' : 'Offline'}
            </span>
          </div>
          <p className="text-[8px] font-black text-slate-300 dark:text-slate-700 uppercase tracking-[0.4em]">Apollo Intelligence v2.4.29 • 2026</p>

        </div>
      </main>
    </>
  );
};

export default Settings;
