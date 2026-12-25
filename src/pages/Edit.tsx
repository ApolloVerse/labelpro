import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useProducts } from '../hooks/useProducts';
import type { Observation } from '../types';
import { ProductFormFields, ObservationsSection } from '../components/ProductFormFields';
import { useProductForm } from '../hooks/useProductForm';

const Edit = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { products, updateProduct, deleteProduct, isDeveloper } = useProducts();

  const existingProduct = products.find(p => p.id === id);
  const {
    formData,
    setFormData,
    newObservation,
    setNewObservation,
    handleChange,
    handleImageChange,
    handleRemoveImage,
    handleAddObservation,
    handleRemoveObservation,
  } = useProductForm(existingProduct);

  const [editingObsId, setEditingObsId] = useState<string | null>(null);
  const [editingObsText, setEditingObsText] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Only load form data when the product id changes (navigation).
  // Do NOT include existingProduct in deps — real-time updates would overwrite user edits.
  useEffect(() => {
    const product = products.find(p => p.id === id);
    if (product) {
      setFormData(product);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!existingProduct) return <div className="p-10 text-center">Carregando produto...</div>;

  const startEditingObservation = (obs: Observation) => {
    setEditingObsId(obs.id);
    setEditingObsText(obs.text);
  };

  const saveEditingObservation = () => {
    if (editingObsId && editingObsText.trim()) {
      const now = Date.now();
      const dateStr = new Date(now).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });

      setFormData(prev => prev ? ({
        ...prev,
        observations: (prev.observations || []).map(o =>
          o.id === editingObsId ? { ...o, text: editingObsText.trim().toUpperCase(), timestamp: now, date: dateStr } : o
        )
      }) : prev);
      setEditingObsId(null);
      setEditingObsText('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name) {
      alert("Nome do Produto é obrigatório.");
      return;
    }

    if (formData && id) {
      setIsSaving(true);
      try {
        await updateProduct(id, formData);
        setIsSaving(false);
        setIsSuccess(true);
        await new Promise(resolve => setTimeout(resolve, 1500));
        navigate('/');
      } catch {
        setIsSaving(false);
      }
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-[var(--bg-app)]/80 backdrop-blur-md border-b border-[var(--card-border)]">
        <div className="flex items-center p-4 justify-between max-w-2xl lg:max-w-4xl mx-auto w-full">
          <Link to="/produtos" className="text-[var(--text-main)] flex size-10 shrink-0 items-center justify-center cursor-pointer hover:bg-primary/10 rounded-full transition-colors">
            <span className="material-symbols-outlined">arrow_back</span>
          </Link>
          <h2 className="text-[var(--text-main)] text-lg font-bold leading-tight tracking-tight flex-1 text-center font-black uppercase tracking-tight">Editar Rótulo</h2>
          <div className="w-10"></div>
        </div>
      </header>

      <main className="flex-1 max-w-md md:max-w-3xl lg:max-w-4xl mx-auto w-full pb-24 lg:pb-12">
        <form onSubmit={handleSubmit} className="p-4 space-y-6">
          <ProductFormFields
            formData={formData}
            isDeveloper={isDeveloper}
            onChange={handleChange}
            onImageChange={handleImageChange}
            onRemoveImage={handleRemoveImage}
          />

          {isDeveloper && (
            <ObservationsSection
              observations={formData.observations || []}
              newObservation={newObservation}
              onNewObservationChange={setNewObservation}
              onAddObservation={handleAddObservation}
              onRemoveObservation={handleRemoveObservation}
              editingObsId={editingObsId}
              editingObsText={editingObsText}
              onEditingObsTextChange={setEditingObsText}
              onStartEditing={startEditingObservation}
              onSaveEditing={saveEditingObservation}
              onCancelEditing={() => { setEditingObsId(null); setEditingObsText(''); }}
            />
          )}

          <div className="pt-4 space-y-4">
            {isDeveloper ? (
              <>
                <button
                  type="submit"
                  disabled={isSaving || isSuccess}
                  className="w-full flex items-center justify-center gap-2 rounded-[24px] h-16 bg-primary text-black font-black text-lg hover:brightness-110 shadow-xl shadow-primary/20 disabled:opacity-50 transition-all active:scale-95"
                >
                  <span className={`material-symbols-outlined ${isSaving ? 'animate-spin' : ''}`}>
                    {isSaving ? 'sync' : 'update'}
                  </span>
                  {isSaving ? 'ATUALIZANDO...' : 'ATUALIZAR REGISTRO'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Tem certeza que deseja excluir este registro permanentemente?')) {
                      deleteProduct(id!);
                      navigate('/');
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-[24px] h-14 bg-red-500/10 text-red-500 font-black text-sm uppercase tracking-widest hover:bg-red-500 hover:text-white transition-all border border-red-500/20 active:scale-95"
                >
                  <span className="material-symbols-outlined">delete_forever</span>
                  EXCLUIR REGISTRO
                </button>
              </>
            ) : (
              <div className="p-6 bg-slate-100 dark:bg-white/5 rounded-[32px] border border-dashed border-slate-200 dark:border-white/5 text-center">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 dark:text-slate-600">Acesso Restrito para Edição</p>
              </div>
            )}
          </div>
        </form>
      </main>

      <AnimatePresence>
        {isSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-background-dark/80 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.5, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-[var(--card-bg)] p-8 rounded-[40px] flex flex-col items-center gap-4 shadow-2xl border border-primary/20"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", damping: 12, delay: 0.2 }}
                className="size-24 bg-primary rounded-full flex items-center justify-center text-black"
              >
                <span className="material-symbols-outlined text-6xl font-black">check</span>
              </motion.div>
              <h2 className="text-2xl font-black text-[var(--text-main)] uppercase tracking-tighter">SUCESSO!</h2>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Edit;
