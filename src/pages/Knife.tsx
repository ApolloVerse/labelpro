import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../lib/supabase';
import { useProducts } from '../hooks/useProducts';

const STORAGE_ID = '00000000-0000-0000-0000-00000000faca';
const LOCAL_KEY = 'apollo_knife_history_v1';

interface KnifeMeasure {
  upper: [string, string, string];
  upperHeight: string;
  lower: [string, string, string];
  lowerHeight: string;
}

export interface KnifeRecord {
  id: string;
  changeDate: string; // YYYY-MM-DD
  before: KnifeMeasure;
  after: KnifeMeasure;
  comment?: string;
  createdAt: number;
  updatedAt: number;
}

const emptyMeasure = (): KnifeMeasure => ({
  upper: ['', '', ''],
  upperHeight: '',
  lower: ['', '', ''],
  lowerHeight: '',
});

const todayISO = () => new Date().toISOString().slice(0, 10);

function formatDateBR(iso: string): string {
  if (!iso) return 'SEM DATA';
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

function formatDateTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

function sortRecords(list: KnifeRecord[]): KnifeRecord[] {
  return [...list].sort((a, b) => {
    const dateDiff = (b.changeDate || '').localeCompare(a.changeDate || '');
    if (dateDiff !== 0) return dateDiff;
    return (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0);
  });
}

function createEmptyDraft(): KnifeRecord {
  const now = Date.now();
  return {
    id: '',
    changeDate: todayISO(),
    before: emptyMeasure(),
    after: emptyMeasure(),
    comment: '',
    createdAt: now,
    updatedAt: now,
  };
}

interface MeasureBlockProps {
  title: string;
  badgeColor: string;
  measure: KnifeMeasure;
  disabled: boolean;
  onChange: (next: KnifeMeasure) => void;
}

function MeasureBlock({ title, badgeColor, measure, disabled, onChange }: MeasureBlockProps) {
  const updateValue = (group: 'upper' | 'lower', idx: 0 | 1 | 2, val: string) => {
    const nextArr = [...measure[group]] as [string, string, string];
    nextArr[idx] = val.toUpperCase();
    onChange({ ...measure, [group]: nextArr });
  };

  return (
    <div className="card-premium p-4 md:p-5 space-y-4">
      <div className="flex items-center gap-2">
        <span className={`px-3 py-1 rounded-xl text-[11px] font-black uppercase tracking-widest ${badgeColor}`}>
          {title}
        </span>
      </div>

      {/* Faca Superior mm (5°) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Faca Superior mm
          </label>
          <span className="text-[10px] font-black text-primary bg-primary/15 px-2 py-0.5 rounded-lg">
            5°
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
          <div className="md:col-span-8 grid grid-cols-3 bg-[var(--bg-app)] border border-[var(--card-border)] rounded-xl overflow-hidden divide-x divide-[var(--card-border)] focus-within:border-primary transition-colors">
            {([0, 1, 2] as const).map((i) => (
              <input
                key={i}
                type="text"
                inputMode="decimal"
                disabled={disabled}
                placeholder={`Valor ${i + 1}`}
                value={measure.upper[i]}
                onChange={(e) => updateValue('upper', i, e.target.value)}
                className="w-full bg-transparent py-3 px-2 text-center font-black text-sm text-[var(--text-main)] focus:outline-none uppercase disabled:opacity-60"
              />
            ))}
          </div>
          <div className="md:col-span-4 flex items-center gap-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider shrink-0">
              Altura
            </span>
            <input
              type="text"
              inputMode="decimal"
              disabled={disabled}
              placeholder="0,00"
              value={measure.upperHeight}
              onChange={(e) => onChange({ ...measure, upperHeight: e.target.value.toUpperCase() })}
              className="w-full bg-[var(--bg-app)] border border-[var(--card-border)] rounded-xl py-3 px-3 text-center font-black text-sm text-[var(--text-main)] focus:outline-none focus:border-primary uppercase disabled:opacity-60"
            />
          </div>
        </div>
      </div>

      {/* Faca Inferior mm (10°) */}
      <div className="space-y-2 pt-2 border-t border-[var(--card-border)]/60">
        <div className="flex items-center justify-between">
          <label className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Faca Inferior mm
          </label>
          <span className="text-[10px] font-black text-sky-400 bg-sky-500/15 px-2 py-0.5 rounded-lg">
            10°
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center">
          <div className="md:col-span-8 grid grid-cols-3 bg-[var(--bg-app)] border border-[var(--card-border)] rounded-xl overflow-hidden divide-x divide-[var(--card-border)] focus-within:border-primary transition-colors">
            {([0, 1, 2] as const).map((i) => (
              <input
                key={i}
                type="text"
                inputMode="decimal"
                disabled={disabled}
                placeholder={`Valor ${i + 1}`}
                value={measure.lower[i]}
                onChange={(e) => updateValue('lower', i, e.target.value)}
                className="w-full bg-transparent py-3 px-2 text-center font-black text-sm text-[var(--text-main)] focus:outline-none uppercase disabled:opacity-60"
              />
            ))}
          </div>
          <div className="md:col-span-4 flex items-center gap-2">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider shrink-0">
              Altura
            </span>
            <input
              type="text"
              inputMode="decimal"
              disabled={disabled}
              placeholder="0,00"
              value={measure.lowerHeight}
              onChange={(e) => onChange({ ...measure, lowerHeight: e.target.value.toUpperCase() })}
              className="w-full bg-[var(--bg-app)] border border-[var(--card-border)] rounded-xl py-3 px-3 text-center font-black text-sm text-[var(--text-main)] focus:outline-none focus:border-primary uppercase disabled:opacity-60"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

const Knife = () => {
  const navigate = useNavigate();
  const { isDeveloper, loginAsDeveloper } = useProducts();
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

  const [records, setRecords] = useState<KnifeRecord[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_KEY);
      return saved ? sortRecords(JSON.parse(saved)) : [];
    } catch {
      return [];
    }
  });
  const [draft, setDraft] = useState<KnifeRecord>(createEmptyDraft);
  const [isEditing, setIsEditing] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const showFeedback = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2800);
  };

  const persistRecords = async (next: KnifeRecord[]) => {
    const sorted = sortRecords(next);
    setRecords(sorted);
    try {
      localStorage.setItem(LOCAL_KEY, JSON.stringify(sorted));
    } catch { /* ignore */ }

    if (!navigator.onLine) return;

    const payload = {
      id: STORAGE_ID,
      name: '__APOLLO_KNIFE_HISTORY__',
      speed: '',
      repetition: '',
      perimeter: '',
      cut: '',
      chagrim: '',
      paperType: '',
      image: '',
      observations: [
        {
          id: 'KNIFE_HISTORY',
          text: JSON.stringify(sorted),
          timestamp: Date.now(),
          date: new Date().toLocaleDateString('pt-BR'),
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const { error } = await supabase
      .from('products')
      .upsert([payload], { onConflict: 'id' });

    if (error) {
      console.warn('Erro ao sincronizar histórico da faca:', error.message);
      showFeedback(`ERRO DE SYNC: ${error.message}`);
      return false;
    }
    return true;
  };

  useEffect(() => {
    const loadRemote = async () => {
      let localList: KnifeRecord[] = [];
      try {
        const saved = localStorage.getItem(LOCAL_KEY);
        localList = saved ? JSON.parse(saved) : [];
        if (!Array.isArray(localList)) localList = [];
      } catch {
        localList = [];
      }

      if (!navigator.onLine) {
        setIsSyncing(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('products')
          .select('observations')
          .eq('id', STORAGE_ID)
          .maybeSingle();

        if (!error && data && Array.isArray(data.observations)) {
          // Supabase row exists: it is the single source of truth so deletions sync cleanly across PC & mobile
          const entry = data.observations.find((o: any) => o?.id === 'KNIFE_HISTORY');
          let remoteList: KnifeRecord[] = [];
          if (entry?.text) {
            const parsed = JSON.parse(entry.text) as KnifeRecord[];
            if (Array.isArray(parsed)) remoteList = parsed;
          }
          const sorted = sortRecords(remoteList);
          setRecords(sorted);
          try {
            localStorage.setItem(LOCAL_KEY, JSON.stringify(sorted));
          } catch { /* ignore */ }
        } else if (!error && !data && localList.length > 0) {
          // First-time migration only: remote row doesn't exist yet, upload local records
          await persistRecords(localList);
        }
      } catch (e) {
        console.warn('Erro ao carregar histórico da faca:', e);
      } finally {
        setIsSyncing(false);
      }
    };
    loadRemote();

    // Real-time sync between mobile & PC for knife history
    const channel = supabase
      .channel('knife_history_realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products', filter: `id=eq.${STORAGE_ID}` },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            setRecords([]);
            try { localStorage.setItem(LOCAL_KEY, '[]'); } catch { /* ignore */ }
            return;
          }
          const obs = (payload.new as { observations?: any[] })?.observations;
          if (Array.isArray(obs)) {
            const entry = obs.find((o: any) => o?.id === 'KNIFE_HISTORY');
            if (entry?.text) {
              try {
                const parsed = JSON.parse(entry.text) as KnifeRecord[];
                if (Array.isArray(parsed)) {
                  const sorted = sortRecords(parsed);
                  setRecords(sorted);
                  try { localStorage.setItem(LOCAL_KEY, JSON.stringify(sorted)); } catch { /* ignore */ }
                }
              } catch { /* ignore */ }
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const handleSave = async () => {
    if (!isDeveloper) {
      showFeedback('ATIVAR MODO DESENVOLVEDOR PARA SALVAR');
      return;
    }
    if (!draft.changeDate) {
      showFeedback('INFORME O DIA DA TROCA DE FACA');
      return;
    }

    setIsSaving(true);
    const now = Date.now();
    const isExisting = Boolean(draft.id && records.some((r) => r.id === draft.id));
    const savedRecord: KnifeRecord = {
      ...draft,
      id: isExisting ? draft.id : crypto.randomUUID(),
      createdAt: isExisting ? draft.createdAt : now,
      updatedAt: now,
    };

    const nextRecords = isExisting
      ? records.map((r) => (r.id === savedRecord.id ? savedRecord : r))
      : [savedRecord, ...records];

    const ok = await persistRecords(nextRecords);
    setDraft(savedRecord);
    setIsEditing(false);
    setIsSaving(false);
    if (ok !== false) {
      showFeedback(isExisting ? 'REGISTRO ATUALIZADO E SINCRONIZADO!' : 'SALVO E SINCRONIZADO!');
    }
  };

  const handleEditClick = () => {
    if (!isDeveloper) {
      showFeedback('ATIVAR MODO DESENVOLVEDOR PARA EDITAR');
      return;
    }
    setIsEditing(true);
  };

  const handleNewRecord = () => {
    setDraft(createEmptyDraft());
    setIsEditing(true);
  };

  const handleLoadRecord = (rec: KnifeRecord) => {
    setDraft(JSON.parse(JSON.stringify(rec)));
    setIsEditing(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteRecord = async (id: string) => {
    if (!isDeveloper) return;
    if (!window.confirm('Deseja excluir este registro do histórico de facas?')) return;
    const next = records.filter((r) => r.id !== id);
    await persistRecords(next);
    if (draft.id === id) {
      setDraft(createEmptyDraft());
      setIsEditing(true);
    }
    showFeedback('REGISTRO EXCLUÍDO');
  };

  const inputsDisabled = !isDeveloper || !isEditing;

  const formatTriple = (arr: [string, string, string]) =>
    arr.map((v) => v || '—').join(' | ');

  if (!isDeveloper) {
    return (
      <div className="flex-1 max-w-2xl lg:max-w-5xl mx-auto w-full pb-32 lg:pb-12 px-4 flex flex-col items-center justify-center min-h-[80vh]">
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
            <p className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest mt-1">
              Insira a senha de administrador para acessar a aba Faca
            </p>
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
                onClick={() => navigate('/')}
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
    <div className="flex-1 max-w-2xl lg:max-w-7xl mx-auto w-full pb-32 lg:pb-12 px-4 lg:px-8">
      <header className="sticky top-0 z-40 bg-[var(--bg-app)]/95 backdrop-blur-md py-4 mb-4">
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

      <main className="space-y-4">
        {/* Feedback toast */}
        <AnimatePresence>
          {feedback && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="p-3 rounded-2xl bg-primary/20 border border-primary/40 text-primary text-xs font-black uppercase tracking-widest text-center"
            >
              {feedback}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Two-column PC Layout: Form (left) + Histórico (right) */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Coluna Esquerda — Formulário */}
          <div className="xl:col-span-8 space-y-4">
            {/* Dia da troca de faca */}
            <div className="card-premium p-4 md:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="size-10 rounded-xl bg-primary/15 flex items-center justify-center text-primary shrink-0">
                  <span className="material-symbols-outlined text-xl">calendar_today</span>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                    Dia da troca de faca *
                  </label>
                  <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                    {draft.id ? `Editando registro de ${formatDateBR(draft.changeDate)}` : 'Novo registro de troca'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  disabled={inputsDisabled}
                  value={draft.changeDate}
                  onChange={(e) => setDraft({ ...draft, changeDate: e.target.value })}
                  className="bg-[var(--bg-app)] border border-[var(--card-border)] rounded-xl py-2.5 px-3 font-black text-sm text-[var(--text-main)] focus:outline-none focus:border-primary disabled:opacity-60"
                />
                {draft.id && (
                  <button
                    type="button"
                    onClick={handleNewRecord}
                    className="h-10 px-3 rounded-xl border border-[var(--card-border)] text-[10px] font-black uppercase tracking-wider text-slate-400 hover:border-primary hover:text-primary transition-all"
                  >
                    Novo
                  </button>
                )}
              </div>
            </div>

            {/* Antes & Depois side by side */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <MeasureBlock
                title="Antes"
                badgeColor="bg-amber-500/20 text-amber-400"
                measure={draft.before}
                disabled={inputsDisabled}
                onChange={(next) => setDraft({ ...draft, before: next })}
              />
              <MeasureBlock
                title="Depois"
                badgeColor="bg-emerald-500/20 text-emerald-400"
                measure={draft.after}
                disabled={inputsDisabled}
                onChange={(next) => setDraft({ ...draft, after: next })}
              />
            </div>

            {/* Comentário / Observação */}
            <div className="card-premium p-4 md:p-5 space-y-2">
              <label className="flex items-center gap-2 text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                <span className="material-symbols-outlined text-base text-primary">notes</span>
                Comentário / Observação
              </label>
              <textarea
                rows={3}
                disabled={inputsDisabled}
                placeholder="Registre detalhes, motivo da troca ou observações para consulta futura..."
                value={draft.comment || ''}
                onChange={(e) => setDraft({ ...draft, comment: e.target.value.toUpperCase() })}
                className="w-full bg-[var(--bg-app)] border border-[var(--card-border)] rounded-xl p-3 text-sm font-bold text-[var(--text-main)] focus:outline-none focus:border-primary uppercase resize-y disabled:opacity-60"
              />
            </div>

            {/* Botões Salvar e Editar */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!isDeveloper || isSaving || !isEditing}
                onClick={handleSave}
                className="h-13 rounded-2xl bg-primary text-black font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/20 hover:brightness-110 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-xl">save</span>
                {isSaving ? 'Salvando...' : 'Salvar'}
              </button>
              <button
                type="button"
                disabled={!isDeveloper || isEditing}
                onClick={handleEditClick}
                className="h-13 rounded-2xl bg-[var(--card-bg)] border-2 border-[var(--card-border)] text-[var(--text-main)] font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2 hover:border-primary hover:text-primary active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <span className="material-symbols-outlined text-xl">edit</span>
                Editar
              </button>
            </div>
          </div>

          {/* Coluna Direita — Histórico de Trocas */}
          <section className="xl:col-span-4 space-y-3 xl:sticky xl:top-24">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                <span className="material-symbols-outlined text-base text-primary">history</span>
                Histórico de Trocas ({records.length})
              </h2>
              {isSyncing && (
                <span className="text-[10px] font-bold text-primary uppercase tracking-wider animate-pulse">
                  Sincronizando...
                </span>
              )}
            </div>

            {records.length === 0 ? (
              <div className="card-premium p-8 text-center">
                <span className="material-symbols-outlined text-4xl text-slate-300 dark:text-slate-600 mb-2">
                  content_cut
                </span>
                <p className="text-xs font-black text-slate-400 uppercase tracking-widest">
                  Nenhum registro salvo ainda
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-1 gap-3 xl:max-h-[calc(100vh-180px)] xl:overflow-y-auto xl:pr-1">
              {records.map((rec) => {
                const isSelected = draft.id === rec.id;
                return (
                  <motion.div
                    key={rec.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`card-premium p-4 space-y-3 border transition-all ${
                      isSelected ? 'border-primary' : 'border-[var(--card-border)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-black text-[var(--text-main)] uppercase flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-base text-primary">event</span>
                          {formatDateBR(rec.changeDate)}
                        </p>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                          Salvo em {formatDateTime(rec.updatedAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleLoadRecord(rec)}
                          className="px-3 py-1.5 rounded-xl bg-primary/15 text-primary text-[10px] font-black uppercase tracking-wider hover:bg-primary hover:text-black transition-all"
                        >
                          Abrir
                        </button>
                        {isDeveloper && (
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(rec.id)}
                            className="size-8 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center hover:bg-red-500 hover:text-white transition-all"
                            aria-label="Excluir registro"
                          >
                            <span className="material-symbols-outlined text-base">delete</span>
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div className="bg-[var(--bg-app)] rounded-xl p-2.5 space-y-1 border border-[var(--card-border)]">
                        <span className="font-black text-amber-400 uppercase tracking-wider">Antes</span>
                        <p className="font-bold text-[var(--text-main)]">
                          Sup 5°: {formatTriple(rec.before.upper)}
                        </p>
                        <p className="text-slate-400 font-bold">Alt: {rec.before.upperHeight || '—'}</p>
                        <p className="font-bold text-[var(--text-main)] pt-1 border-t border-[var(--card-border)]/50">
                          Inf 10°: {formatTriple(rec.before.lower)}
                        </p>
                        <p className="text-slate-400 font-bold">Alt: {rec.before.lowerHeight || '—'}</p>
                      </div>
                      <div className="bg-[var(--bg-app)] rounded-xl p-2.5 space-y-1 border border-[var(--card-border)]">
                        <span className="font-black text-emerald-400 uppercase tracking-wider">Depois</span>
                        <p className="font-bold text-[var(--text-main)]">
                          Sup 5°: {formatTriple(rec.after.upper)}
                        </p>
                        <p className="text-slate-400 font-bold">Alt: {rec.after.upperHeight || '—'}</p>
                        <p className="font-bold text-[var(--text-main)] pt-1 border-t border-[var(--card-border)]/50">
                          Inf 10°: {formatTriple(rec.after.lower)}
                        </p>
                        <p className="text-slate-400 font-bold">Alt: {rec.after.lowerHeight || '—'}</p>
                      </div>
                    </div>

                    {rec.comment && (
                      <div className="bg-[var(--bg-app)] rounded-xl p-2.5 border border-[var(--card-border)]/70">
                        <p className="text-[9px] font-black text-primary uppercase tracking-wider mb-0.5 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[12px]">notes</span>
                          Comentário
                        </p>
                        <p className="text-[11px] font-bold text-[var(--text-main)] uppercase leading-snug break-words">
                          {rec.comment}
                        </p>
                      </div>
                    )}
                  </motion.div>
                );
              })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};

export default Knife;
