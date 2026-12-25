import React, { useState } from 'react';
import type { Product, Observation } from '../types';
import { AnglePickerModal, getAngleStatusLabel } from './AnglePickerModal';

interface ProductFormFieldsProps {
  formData: Partial<Product>;
  isDeveloper: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => void;
  onImageChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveImage: () => void;
}

export function ProductFormFields({
  formData,
  isDeveloper,
  onChange,
  onImageChange,
  onRemoveImage,
}: ProductFormFieldsProps) {
  const [showAngleModal, setShowAngleModal] = useState(false);

  const hasSavedAngle = typeof formData.alignmentAngle === 'number' && !isNaN(formData.alignmentAngle);
  const initialModalAngle = hasSavedAngle
    ? (formData.alignmentAngle as number)
    : formData.alignment === 'ABERTO' || formData.alignment === 'MAIS ABERTO'
      ? 90
      : 0;
  const displayedAngleLabel = hasSavedAngle
    ? `${(formData.alignmentAngle as number).toFixed((formData.alignmentAngle as number) % 1 === 0 ? 0 : 1).replace('.', ',')}° • ${(formData.alignment || getAngleStatusLabel(formData.alignmentAngle as number)).toUpperCase()}`
    : formData.alignment
      ? `${formData.alignment.toUpperCase()} (AJUSTAR)`
      : 'DEFINIR POSIÇÃO';

  const handleSaveAngle = (angle: number, statusLabel: string) => {
    onChange({ target: { name: 'alignmentAngle', value: String(angle) } } as React.ChangeEvent<HTMLInputElement>);
    onChange({ target: { name: 'alignment', value: statusLabel } } as React.ChangeEvent<HTMLInputElement>);
    setShowAngleModal(false);
  };

  return (
    <>
      <div className="card-premium p-4 space-y-4">
        <div>
          <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Produto *</label>
          <input readOnly={!isDeveloper} required type="text" name="name" value={formData.name || ''} onChange={onChange} className="w-full bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-3 text-[var(--text-main)] focus:outline-none focus:border-primary uppercase font-bold text-sm" />
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Foto do Produto</label>
          <div className="space-y-3">
            {formData.image ? (
              <div className="relative size-40 mx-auto bg-primary/10 rounded-2xl overflow-hidden shadow-xl border-2 border-primary/20">
                <img src={formData.image} alt="Preview" className="w-full h-full object-cover" />
                {isDeveloper && (
                  <button
                    type="button"
                    onClick={onRemoveImage}
                    className="absolute top-2 right-2 size-8 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 shadow-md transition-all active:scale-90"
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                )}
              </div>
            ) : isDeveloper ? (
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col items-center justify-center gap-2 p-4 bg-[var(--card-bg)] border-2 border-dashed border-primary/20 rounded-2xl cursor-pointer hover:bg-primary/5 transition-colors">
                  <span className="material-symbols-outlined text-primary text-3xl">photo_camera</span>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Tirar Foto</span>
                  <input type="file" accept="image/*" capture="environment" onChange={onImageChange} className="hidden" />
                </label>
                <label className="flex flex-col items-center justify-center gap-2 p-4 bg-[var(--card-bg)] border-2 border-dashed border-primary/20 rounded-2xl cursor-pointer hover:bg-primary/5 transition-colors">
                  <span className="material-symbols-outlined text-primary text-3xl">image</span>
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-500">Galeria</span>
                  <input type="file" accept="image/*" onChange={onImageChange} className="hidden" />
                </label>
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-100 dark:bg-black/20 rounded-2xl border border-dashed border-slate-200 dark:border-white/5">
                <span className="material-symbols-outlined text-slate-300 dark:text-slate-700 text-4xl">block</span>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 dark:text-slate-600 mt-2">Somente Visualização</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="card-premium p-4 space-y-4">
        {/* Velocidade legada preservada */}
        <div>
          <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Velocidade Atual</label>
          <input readOnly={!isDeveloper} type="text" name="speed" value={formData.speed || ''} onChange={onChange} className="w-full bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-3 text-[var(--text-main)] focus:outline-none focus:border-primary uppercase font-bold text-sm" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-1">
            <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Vel. Nominal</label>
            <input readOnly={!isDeveloper} type="text" name="nominalSpeed" value={formData.nominalSpeed || ''} onChange={onChange} className="w-full bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-3 text-[var(--text-main)] focus:outline-none focus:border-primary uppercase font-bold text-sm" />
          </div>
          <div className="col-span-1">
            <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Vel. Máx. Rodou</label>
            <input readOnly={!isDeveloper} type="text" name="maxSpeed" value={formData.maxSpeed || ''} onChange={onChange} className="w-full bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-3 text-[var(--text-main)] focus:outline-none focus:border-primary uppercase font-bold text-sm" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-1">
            <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Repetição</label>
            <input readOnly={!isDeveloper} type="text" name="repetition" value={formData.repetition || ''} onChange={onChange} className="w-full bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-3 text-[var(--text-main)] focus:outline-none focus:border-primary uppercase font-bold text-sm" />
          </div>
          <div className="col-span-1">
            <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Ângulo</label>
            <button
              type="button"
              onClick={() => setShowAngleModal(true)}
              className={`w-full bg-[var(--card-bg)] border rounded-xl p-3 text-left flex items-center justify-between gap-2 transition-all active:scale-[0.98] cursor-pointer ${
                hasSavedAngle
                  ? 'border-orange-400/60 hover:border-orange-400'
                  : 'border-[var(--card-border)] hover:border-primary'
              }`}
            >
              <span className={`font-bold text-xs uppercase truncate ${hasSavedAngle ? 'text-orange-400' : 'text-[var(--text-main)]'}`}>
                {displayedAngleLabel}
              </span>
              <span className={`material-symbols-outlined text-[18px] shrink-0 ${hasSavedAngle ? 'text-orange-400' : 'text-primary'}`}>
                settings
              </span>
            </button>
          </div>
        </div>
      </div>

      <div className="card-premium p-4 space-y-4">
        <div>
          <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Chagrim</label>
          <select disabled={!isDeveloper} name="chagrim" value={formData.chagrim || ''} onChange={onChange} className="w-full bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-3 text-[var(--text-main)] focus:outline-none focus:border-primary uppercase font-bold text-sm">
            <option value="">SELECIONE...</option>
            <option value="SIM">SIM</option>
            <option value="NÃO">NÃO</option>
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Tipo de Papel</label>
          <select disabled={!isDeveloper} name="paperType" value={formData.paperType || ''} onChange={onChange} className="w-full bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-3 text-[var(--text-main)] focus:outline-none focus:border-primary uppercase font-bold text-sm">
            <option value="">SELECIONE...</option>
            <option value="METALIZADO">METALIZADO</option>
            <option value="COUCHÊ">COUCHÊ</option>
          </select>
        </div>
      </div>

      <div className="card-premium p-4 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-1">
            <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Perimetro</label>
            <input readOnly={!isDeveloper} type="text" name="perimeter" value={formData.perimeter || ''} onChange={onChange} className="w-full bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-3 text-[var(--text-main)] focus:outline-none focus:border-primary uppercase font-bold text-sm" />
          </div>
          <div className="col-span-1">
            <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-1">Corte Atual</label>
            <input readOnly={!isDeveloper} type="text" name="cut" value={formData.cut || ''} onChange={onChange} className="w-full bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-3 text-[var(--text-main)] focus:outline-none focus:border-primary uppercase font-bold text-sm" />
            
            {formData.cutHistory && formData.cutHistory.length > 0 && (
              <div className="mt-2">
                <label className="block text-[9px] font-black text-primary/70 uppercase tracking-widest mb-1">Historico de Cortes</label>
                <select disabled={!isDeveloper} value="" onChange={(e) => { if (e.target.value) onChange({ target: { name: 'cut', value: e.target.value } } as any); }} className="w-full bg-[var(--bg-app)] border border-primary/20 rounded-lg p-2 text-[var(--text-main)] focus:outline-none focus:border-primary text-xs">
                  <option value="">Selecione um anterior...</option>
                  {formData.cutHistory.map((c: any, i: number) => (
                    <option key={i} value={c.value}>{c.value} ({c.date})</option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* ── Luz do Sensor de Corte ── */}
        <div>
          <label className="block text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[14px] text-primary">sensors</span>
              Luz do Sensor de Corte
            </span>
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {/* BRANCA */}
            <button
              type="button"
              disabled={!isDeveloper}
              onClick={() => onChange({ target: { name: 'cutSensorLight', value: formData.cutSensorLight === 'BRANCA' ? '' : 'BRANCA' } } as any)}
              className={`relative flex flex-col items-center justify-center gap-1.5 py-3 px-1 rounded-xl border-2 transition-all active:scale-95 ${
                formData.cutSensorLight === 'BRANCA'
                  ? 'border-white bg-white/20 shadow-lg shadow-white/20'
                  : 'border-white/20 bg-white/5 hover:border-white/40'
              } ${!isDeveloper ? 'opacity-60 cursor-default' : 'cursor-pointer'}`}
            >
              <div className={`size-5 rounded-full border-2 transition-all ${
                formData.cutSensorLight === 'BRANCA'
                  ? 'bg-white border-white shadow-[0_0_12px_4px_rgba(255,255,255,0.6)]'
                  : 'bg-white/30 border-white/40'
              }`} />
              <span className="text-[9px] font-black uppercase tracking-wider text-slate-300 dark:text-slate-400">Branca</span>
              {formData.cutSensorLight === 'BRANCA' && (
                <span className="absolute top-1.5 right-1.5 material-symbols-outlined text-[10px] text-white">check_circle</span>
              )}
            </button>

            {/* AZUL */}
            <button
              type="button"
              disabled={!isDeveloper}
              onClick={() => onChange({ target: { name: 'cutSensorLight', value: formData.cutSensorLight === 'AZUL' ? '' : 'AZUL' } } as any)}
              className={`relative flex flex-col items-center justify-center gap-1.5 py-3 px-1 rounded-xl border-2 transition-all active:scale-95 ${
                formData.cutSensorLight === 'AZUL'
                  ? 'border-blue-400 bg-blue-500/20 shadow-lg shadow-blue-400/20'
                  : 'border-blue-400/20 bg-blue-500/5 hover:border-blue-400/40'
              } ${!isDeveloper ? 'opacity-60 cursor-default' : 'cursor-pointer'}`}
            >
              <div className={`size-5 rounded-full border-2 transition-all ${
                formData.cutSensorLight === 'AZUL'
                  ? 'bg-blue-400 border-blue-300 shadow-[0_0_12px_4px_rgba(96,165,250,0.7)]'
                  : 'bg-blue-400/30 border-blue-400/40'
              }`} />
              <span className="text-[9px] font-black uppercase tracking-wider text-slate-300 dark:text-slate-400">Azul</span>
              {formData.cutSensorLight === 'AZUL' && (
                <span className="absolute top-1.5 right-1.5 material-symbols-outlined text-[10px] text-blue-400">check_circle</span>
              )}
            </button>

            {/* VERMELHA */}
            <button
              type="button"
              disabled={!isDeveloper}
              onClick={() => onChange({ target: { name: 'cutSensorLight', value: formData.cutSensorLight === 'VERMELHA' ? '' : 'VERMELHA' } } as any)}
              className={`relative flex flex-col items-center justify-center gap-1.5 py-3 px-1 rounded-xl border-2 transition-all active:scale-95 ${
                formData.cutSensorLight === 'VERMELHA'
                  ? 'border-red-400 bg-red-500/20 shadow-lg shadow-red-400/20'
                  : 'border-red-400/20 bg-red-500/5 hover:border-red-400/40'
              } ${!isDeveloper ? 'opacity-60 cursor-default' : 'cursor-pointer'}`}
            >
              <div className={`size-5 rounded-full border-2 transition-all ${
                formData.cutSensorLight === 'VERMELHA'
                  ? 'bg-red-400 border-red-300 shadow-[0_0_12px_4px_rgba(248,113,113,0.7)]'
                  : 'bg-red-400/30 border-red-400/40'
              }`} />
              <span className="text-[9px] font-black uppercase tracking-wider text-slate-300 dark:text-slate-400">Vermelha</span>
              {formData.cutSensorLight === 'VERMELHA' && (
                <span className="absolute top-1.5 right-1.5 material-symbols-outlined text-[10px] text-red-400">check_circle</span>
              )}
            </button>

            {/* VERDE */}
            <button
              type="button"
              disabled={!isDeveloper}
              onClick={() => onChange({ target: { name: 'cutSensorLight', value: formData.cutSensorLight === 'VERDE' ? '' : 'VERDE' } } as any)}
              className={`relative flex flex-col items-center justify-center gap-1.5 py-3 px-1 rounded-xl border-2 transition-all active:scale-95 ${
                formData.cutSensorLight === 'VERDE'
                  ? 'border-green-400 bg-green-500/20 shadow-lg shadow-green-400/20'
                  : 'border-green-400/20 bg-green-500/5 hover:border-green-400/40'
              } ${!isDeveloper ? 'opacity-60 cursor-default' : 'cursor-pointer'}`}
            >
              <div className={`size-5 rounded-full border-2 transition-all ${
                formData.cutSensorLight === 'VERDE'
                  ? 'bg-green-400 border-green-300 shadow-[0_0_12px_4px_rgba(74,222,128,0.7)]'
                  : 'bg-green-400/30 border-green-400/40'
              }`} />
              <span className="text-[9px] font-black uppercase tracking-wider text-slate-300 dark:text-slate-400">Verde</span>
              {formData.cutSensorLight === 'VERDE' && (
                <span className="absolute top-1.5 right-1.5 material-symbols-outlined text-[10px] text-green-400">check_circle</span>
              )}
            </button>
          </div>
        </div>
      </div>
      <AnglePickerModal
        isOpen={showAngleModal}
        initialAngle={initialModalAngle}
        readOnly={!isDeveloper}
        onClose={() => setShowAngleModal(false)}
        onSave={handleSaveAngle}
      />
    </>
  );
}

interface ObservationsSectionProps {
  observations: Observation[];
  newObservation: string;
  onNewObservationChange: (value: string) => void;
  onAddObservation: () => void;
  onRemoveObservation: (id: string) => void;
  editingObsId?: string | null;
  editingObsText?: string;
  onEditingObsTextChange?: (value: string) => void;
  onStartEditing?: (obs: Observation) => void;
  onSaveEditing?: () => void;
  onCancelEditing?: () => void;
}

export function ObservationsSection({
  observations,
  newObservation,
  onNewObservationChange,
  onAddObservation,
  onRemoveObservation,
  editingObsId,
  editingObsText,
  onEditingObsTextChange,
  onStartEditing,
  onSaveEditing,
  onCancelEditing,
}: ObservationsSectionProps) {
  return (
    <div className="card-premium p-4 space-y-4">
      <h3 className="text-xs font-black text-[var(--text-main)] uppercase tracking-tight flex items-center gap-2">
        <span className="material-symbols-outlined text-primary">chat_bubble</span>
        Observações
      </h3>
      <div className="space-y-3">
        {observations.map((obs) => (
          <div key={obs.id} className="flex flex-col p-3 bg-primary/5 dark:bg-white/5 border border-primary/10 rounded-xl hover:border-primary/30 transition-all">
            {editingObsId === obs.id ? (
              <div className="flex flex-col gap-2">
                <textarea
                  autoFocus
                  value={editingObsText || ''}
                  onChange={(e) => onEditingObsTextChange?.(e.target.value.toUpperCase())}
                  className="bg-[var(--bg-app)] border border-primary/30 rounded-lg p-2 text-xs font-bold text-[var(--text-main)] focus:ring-1 focus:ring-primary outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={onCancelEditing} className="text-[10px] font-black text-slate-500">CANCELAR</button>
                  <button type="button" onClick={onSaveEditing} className="text-[10px] font-black text-primary">SALVAR</button>
                </div>
              </div>
            ) : (
              <div className="flex justify-between items-start gap-3">
                <div className="flex flex-col gap-1">
                  <div className="flex items-center gap-1.5 opacity-60">
                    <span className="material-symbols-outlined text-[10px]">schedule</span>
                    <span className="text-[9px] font-black tracking-widest text-primary uppercase">{obs.date}</span>
                  </div>
                  <p className="text-sm font-bold text-[var(--text-main)] uppercase tracking-tight leading-snug">{obs.text}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {onStartEditing && (
                    <button type="button" onClick={() => onStartEditing(obs)} className="size-8 flex items-center justify-center text-slate-400 hover:text-primary transition-colors">
                      <span className="material-symbols-outlined text-lg">edit</span>
                    </button>
                  )}
                  <button type="button" onClick={() => onRemoveObservation(obs.id)} className="size-8 flex items-center justify-center text-slate-400 hover:text-red-500 transition-colors">
                    <span className="material-symbols-outlined text-lg">delete</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
        <div className="flex gap-2 pt-2">
          <input
            type="text"
            value={newObservation}
            onChange={(e) => onNewObservationChange(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onAddObservation();
              }
            }}
            className="flex-1 bg-[var(--card-bg)] border border-[var(--card-border)] rounded-xl p-3 text-[var(--text-main)] focus:outline-none focus:border-primary/50 uppercase font-bold text-sm"
            placeholder="Nova observação..."
          />
          <button type="button" onClick={onAddObservation} className="flex items-center justify-center bg-primary text-black size-12 rounded-xl font-bold hover:brightness-110 shadow-lg shadow-primary/20 active:scale-95 transition-all">
            <span className="material-symbols-outlined">add</span>
          </button>
        </div>
      </div>
    </div>
  );
}
