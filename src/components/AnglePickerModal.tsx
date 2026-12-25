import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface AnglePickerModalProps {
  isOpen: boolean;
  initialAngle: number;
  readOnly?: boolean;
  onClose: () => void;
  onSave: (angle: number, statusLabel: string) => void;
}

const SEQ_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

function normAngle(a: number): number {
  return ((a % 360) + 360) % 360;
}

export function getAngleOpenness(deg: number): number {
  const rad = (normAngle(deg) * Math.PI) / 180;
  return Math.pow(Math.sin(rad), 2);
}

export function getAngleStatusLabel(deg: number): string {
  const openness = getAngleOpenness(deg);
  if (openness < 0.15) return 'Mais Fechado';
  if (openness < 0.5) return 'Fechado';
  if (openness < 0.85) return 'Aberto';
  return 'Mais Aberto';
}

function buildGearTeethPath(): string {
  const teeth = 28;
  const rRoot = 138;
  const rTip = 156;
  let d = '';
  for (let i = 0; i < teeth; i++) {
    const step = (2 * Math.PI) / teeth;
    const a0 = i * step - Math.PI / 2;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.66;
    const a4 = a0 + step * 0.78;
    const pts: [number, number][] = [
      [rRoot * Math.cos(a0), rRoot * Math.sin(a0)],
      [rRoot * Math.cos(a1), rRoot * Math.sin(a1)],
      [rTip * Math.cos(a2), rTip * Math.sin(a2)],
      [rTip * Math.cos(a3), rTip * Math.sin(a3)],
      [rRoot * Math.cos(a4), rRoot * Math.sin(a4)],
    ];
    d +=
      (i === 0 ? 'M ' : 'L ') +
      pts.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' L ') +
      ' ';
  }
  return d + 'Z';
}

function buildSplinedBorePath(): string {
  const splines = 6;
  const rBIn = 34;
  const rBOut = 40;
  let bd = '';
  for (let i = 0; i < splines; i++) {
    const step = (2 * Math.PI) / splines;
    const a0 = i * step - step * 0.25;
    const a1 = i * step + step * 0.25;
    const a2 = (i + 1) * step - step * 0.25;
    const p1 = [rBOut * Math.cos(a0), rBOut * Math.sin(a0)];
    const p2 = [rBOut * Math.cos(a1), rBOut * Math.sin(a1)];
    const p3 = [rBIn * Math.cos(a1), rBIn * Math.sin(a1)];
    const p4 = [rBIn * Math.cos(a2), rBIn * Math.sin(a2)];
    bd += (i === 0 ? `M ${p1[0].toFixed(2)} ${p1[1].toFixed(2)} ` : `L ${p1[0].toFixed(2)} ${p1[1].toFixed(2)} `);
    bd += `L ${p2[0].toFixed(2)} ${p2[1].toFixed(2)} L ${p3[0].toFixed(2)} ${p3[1].toFixed(2)} L ${p4[0].toFixed(2)} ${p4[1].toFixed(2)} `;
  }
  return bd + 'Z';
}

function buildProtractorTicks() {
  const rIn = 174;
  const rOut = 186;
  const rTxt = 206;
  const ticks: {
    angle: number;
    x1: string;
    y1: string;
    x2: string;
    y2: string;
    stroke: string;
    strokeWidth: string;
    isMajor: boolean;
    tx: string;
    ty: string;
  }[] = [];

  for (let a = 0; a < 360; a += 5) {
    const rad = ((a - 90) * Math.PI) / 180;
    const isMajor = a % 30 === 0;
    const isMid = a % 15 === 0;
    const rEnd = isMajor ? rOut + 4 : isMid ? rOut : rIn + 6;
    ticks.push({
      angle: a,
      x1: (rIn * Math.cos(rad)).toFixed(2),
      y1: (rIn * Math.sin(rad)).toFixed(2),
      x2: (rEnd * Math.cos(rad)).toFixed(2),
      y2: (rEnd * Math.sin(rad)).toFixed(2),
      stroke: a === 0 ? '#f97316' : isMajor ? '#cbd5e1' : '#475569',
      strokeWidth: isMajor ? '2' : '1',
      isMajor,
      tx: (rTxt * Math.cos(rad)).toFixed(2),
      ty: (rTxt * Math.sin(rad)).toFixed(2),
    });
  }
  return ticks;
}

export function AnglePickerModal({
  isOpen,
  initialAngle,
  readOnly = false,
  onClose,
  onSave,
}: AnglePickerModalProps) {
  const [angle, setAngle] = useState(() => normAngle(initialAngle));
  const [mode, setMode] = useState<'idle' | 'tween' | 'sequence' | 'spin'>('idle');
  const targetAngleRef = useRef<number | null>(null);
  const seqIdxRef = useRef(0);
  const seqHoldRef = useRef(0);
  const modeRef = useRef(mode);
  const angleRef = useRef(angle);

  modeRef.current = mode;
  angleRef.current = angle;

  useEffect(() => {
    if (isOpen) {
      const normalized = normAngle(initialAngle);
      setAngle(normalized);
      angleRef.current = normalized;
      setMode('idle');
      modeRef.current = 'idle';
      targetAngleRef.current = null;
    }
  }, [isOpen, initialAngle]);

  useEffect(() => {
    if (!isOpen) return;
    let rafId = 0;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const curMode = modeRef.current;

      if (curMode === 'spin') {
        const next = normAngle(angleRef.current + 55 * dt);
        angleRef.current = next;
        setAngle(next);
      } else if (curMode === 'tween' && targetAngleRef.current !== null) {
        const curNorm = normAngle(angleRef.current);
        let diff = targetAngleRef.current - curNorm;
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        if (Math.abs(diff) < 0.4) {
          const finalAngle = normAngle(targetAngleRef.current);
          angleRef.current = finalAngle;
          setAngle(finalAngle);
          modeRef.current = 'idle';
          setMode('idle');
        } else {
          const next = normAngle(angleRef.current + Math.sign(diff) * Math.min(Math.abs(diff), 105 * dt));
          angleRef.current = next;
          setAngle(next);
        }
      } else if (curMode === 'sequence') {
        const curNorm = normAngle(angleRef.current);
        const dest = SEQ_ANGLES[seqIdxRef.current];
        let diff = dest - curNorm;
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        if (Math.abs(diff) < 0.5) {
          angleRef.current = dest;
          setAngle(dest);
          seqHoldRef.current += dt;
          if (seqHoldRef.current >= 1.1) {
            seqHoldRef.current = 0;
            seqIdxRef.current = (seqIdxRef.current + 1) % SEQ_ANGLES.length;
          }
        } else {
          const next = normAngle(angleRef.current + Math.sign(diff) * Math.min(Math.abs(diff), 95 * dt));
          angleRef.current = next;
          setAngle(next);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [isOpen]);

  const gearTeethPath = useMemo(buildGearTeethPath, []);
  const splinedBorePath = useMemo(buildSplinedBorePath, []);
  const protractorTicks = useMemo(buildProtractorTicks, []);

  const a = normAngle(angle);
  const p2 = normAngle(a + 180);
  const pin = normAngle(a + 90);
  const openness = getAngleOpenness(a);
  const statusLabel = getAngleStatusLabel(a);

  const halfGap = 16 + openness * 112;
  const cy = 240;
  const yTop = cy - halfGap;
  const yBot = cy + halfGap;
  const pivotTopY = yTop - 7;
  const pivotBotY = yBot + 7;

  const goToPreset = (preset: number) => {
    targetAngleRef.current = preset;
    modeRef.current = 'tween';
    setMode('tween');
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    modeRef.current = 'idle';
    setMode('idle');
    angleRef.current = val;
    setAngle(val);
  };

  const toggleSequence = () => {
    if (mode === 'sequence') {
      modeRef.current = 'idle';
      setMode('idle');
    } else {
      seqHoldRef.current = 0;
      modeRef.current = 'sequence';
      setMode('sequence');
    }
  };

  const toggleSpin = () => {
    if (mode === 'spin') {
      modeRef.current = 'idle';
      setMode('idle');
    } else {
      modeRef.current = 'spin';
      setMode('spin');
    }
  };

  const handleConfirmSave = () => {
    const rounded = Math.round(normAngle(angle) * 2) / 2;
    onSave(rounded, getAngleStatusLabel(rounded).toUpperCase());
  };

  const presets = [
    { deg: 0, label: '0° Fech. (↑)' },
    { deg: 90, label: '90° Aber. (→)' },
    { deg: 180, label: '180° Fech. (↓)' },
    { deg: 270, label: '270° Aber. (←)' },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-3 bg-black/80 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.94, y: 16 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.94, y: 16 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md md:max-w-3xl lg:max-w-4xl max-h-[92vh] overflow-y-auto bg-[#191d27] border border-[#2d3444] rounded-3xl p-4 md:p-6 shadow-2xl text-slate-100 space-y-3"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-black uppercase tracking-wider text-white leading-tight">
                  Ângulo das Correias
                </h2>
                <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                  {readOnly
                    ? 'Posição salva para este produto (somente leitura)'
                    : 'Ajuste a engrenagem e salve a posição exata deste produto'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="size-8 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center text-slate-300 shrink-0"
                aria-label="Fechar"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            {/* SVG Scene */}
            <svg
              viewBox="0 0 840 480"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-auto bg-[#151821] border border-[#293040] rounded-xl block"
            >
              <rect width="840" height="480" fill="#151821" />

              {/* Transmission & Belts */}
              <g>
                <line x1="295" y1={pivotTopY.toFixed(1)} x2="500" y2="95" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="5 5" />
                <line x1="295" y1={pivotTopY.toFixed(1)} x2="405" y2="205" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="5 5" />
                <line x1="295" y1={pivotBotY.toFixed(1)} x2="405" y2="275" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="5 5" />
                <line x1="295" y1={pivotBotY.toFixed(1)} x2="500" y2="385" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="5 5" />

                {/* Upper Belt */}
                <g transform={`translate(0, ${yTop.toFixed(1)})`}>
                  <rect x="65" y="-14" width="215" height="14" rx="7" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
                  <line x1="74" y1="-7" x2="272" y2="-7" stroke="#38bdf8" strokeWidth="2" strokeDasharray="8 6" />
                  <circle cx="295" cy="-7" r="13" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
                  <circle cx="295" cy="-7" r="5" fill="#38bdf8" />
                  <text x="68" y="-22" fill="#e2e8f0" fontSize="13" fontWeight="700">Correia superior</text>
                </g>

                {/* Lower Belt */}
                <g transform={`translate(0, ${yBot.toFixed(1)})`}>
                  <rect x="65" y="0" width="215" height="14" rx="7" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
                  <line x1="74" y1="7" x2="272" y2="7" stroke="#38bdf8" strokeWidth="2" strokeDasharray="8 6" />
                  <circle cx="295" cy="7" r="13" fill="#1e293b" stroke="#94a3b8" strokeWidth="2" />
                  <circle cx="295" cy="7" r="5" fill="#38bdf8" />
                  <text x="68" y="30" fill="#e2e8f0" fontSize="13" fontWeight="700">Correia inferior</text>
                </g>

                {/* Gap Measure */}
                <g>
                  <line x1="82" y1={yTop.toFixed(1)} x2="82" y2={yBot.toFixed(1)} stroke="#38bdf8" strokeWidth="1.8" strokeDasharray="3 3" />
                  <polygon points={`82,${yTop.toFixed(1)} 78,${(yTop + 7).toFixed(1)} 86,${(yTop + 7).toFixed(1)}`} fill="#38bdf8" />
                  <polygon points={`82,${yBot.toFixed(1)} 78,${(yBot - 7).toFixed(1)} 86,${(yBot - 7).toFixed(1)}`} fill="#38bdf8" />
                  <rect x="94" y="227" width="128" height="26" rx="5" fill="#0f172a" stroke="#334155" strokeWidth="1.2" />
                  <text x="158" y="244" textAnchor="middle" fill="#38bdf8" fontSize="12" fontWeight="700">
                    {statusLabel}
                  </text>
                </g>
              </g>

              {/* Gear & Protractor */}
              <g transform="translate(555, 240)">
                <g>
                  <circle r="174" fill="none" stroke="#475569" strokeWidth="1.6" />
                  {protractorTicks.map((t) => (
                    <g key={t.angle}>
                      <line
                        x1={t.x1}
                        y1={t.y1}
                        x2={t.x2}
                        y2={t.y2}
                        stroke={t.stroke}
                        strokeWidth={t.strokeWidth}
                      />
                      {t.isMajor && (
                        <text
                          x={t.tx}
                          y={t.ty}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="12.5"
                          fontWeight="bold"
                          fill={t.angle === 0 ? '#f97316' : '#cbd5e1'}
                        >
                          {t.angle}°
                        </text>
                      )}
                    </g>
                  ))}
                </g>

                <g transform={`rotate(${a.toFixed(2)})`}>
                  <path d={gearTeethPath} fill="#1e232e" stroke="#f8fafc" strokeWidth="2.2" strokeLinejoin="round" />
                  <circle cx="0" cy="0" r="126" fill="none" stroke="#cbd5e1" strokeWidth="2" />
                  <circle cx="0" cy="0" r="120" fill="none" stroke="#64748b" strokeWidth="1.2" />
                  <circle cx="0" cy="0" r="82" fill="none" stroke="#64748b" strokeWidth="1.2" strokeDasharray="5 5" />
                  <line x1="0" y1="-172" x2="0" y2="120" stroke="#f97316" strokeWidth="1.5" strokeDasharray="4 4" />
                  <path d={splinedBorePath} fill="#151821" stroke="#f8fafc" strokeWidth="2.2" strokeLinejoin="round" />

                  {/* P1 Orange Screw */}
                  <g transform="translate(0, -82)">
                    <circle cx="0" cy="0" r="19" fill="#271a12" stroke="#f97316" strokeWidth="2.4" />
                    <circle cx="0" cy="0" r="14.5" fill="none" stroke="#fb923c" strokeWidth="1.3" />
                    <polygon points="0,-8.5 7.4,-4.25 7.4,4.25 0,8.5 -7.4,4.25 -7.4,-4.25" fill="#151821" stroke="#fb923c" strokeWidth="1.7" />
                    <rect x="-13" y="-33" width="26" height="13" rx="3" fill="#f97316" />
                    <text x="0" y="-23.5" textAnchor="middle" fill="#11141b" fontSize="9.5" fontWeight="800">P1</text>
                  </g>

                  {/* P2 White/Blue Screw */}
                  <g transform="translate(0, 82)">
                    <circle cx="0" cy="0" r="19" fill="#1e232e" stroke="#e2e8f0" strokeWidth="2" />
                    <circle cx="0" cy="0" r="14.5" fill="none" stroke="#94a3b8" strokeWidth="1.2" />
                    <polygon points="0,-8.5 7.4,-4.25 7.4,4.25 0,8.5 -7.4,4.25 -7.4,-4.25" fill="#151821" stroke="#e2e8f0" strokeWidth="1.6" />
                    <rect x="-13" y="21" width="26" height="13" rx="3" fill="#334155" stroke="#94a3b8" strokeWidth="0.8" />
                    <text x="0" y="30.5" textAnchor="middle" fill="#f8fafc" fontSize="9.5" fontWeight="700">P2</text>
                  </g>

                  {/* Auxiliary Pin Hole */}
                  <g transform="translate(45.5, 0)">
                    <circle cx="0" cy="0" r="3.2" fill="#151821" stroke="#e2e8f0" strokeWidth="1.8" />
                  </g>

                  {/* Reference Pointer */}
                  <line x1="0" y1="-156" x2="0" y2="-174" stroke="#f97316" strokeWidth="3" strokeLinecap="round" />
                  <circle cx="0" cy="-174" r="5" fill="#f97316" />
                </g>

                <text x="200" y="215" fill="#94a3b8" fontSize="12" fontWeight="600">28 dentes</text>
              </g>
            </svg>

            {/* Readouts */}
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-[#12151e] border border-[#272e3d] rounded-xl p-2 text-center">
                <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Ângulo Atual (P1)</div>
                <div className="text-base font-black text-orange-400">{a.toFixed(1).replace('.', ',')}°</div>
              </div>
              <div className="bg-[#12151e] border border-[#272e3d] rounded-xl p-2 text-center">
                <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Abertura</div>
                <div className="text-base font-black text-emerald-400">{statusLabel}</div>
              </div>
              <div className="bg-[#12151e] border border-[#272e3d] rounded-xl p-2 text-center">
                <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Parafusos (P1 / P2)</div>
                <div className="text-xs font-black text-sky-400 mt-0.5">{Math.round(a)}° / {Math.round(p2)}°</div>
              </div>
              <div className="bg-[#12151e] border border-[#272e3d] rounded-xl p-2 text-center">
                <div className="text-[9px] font-bold text-slate-400 uppercase tracking-wider">Furo Auxiliar</div>
                <div className="text-xs font-black text-slate-200 mt-0.5">{pin.toFixed(1).replace('.', ',')}°</div>
              </div>
            </div>

            {!readOnly && (
              <>
                {/* Presets */}
                <div className="grid grid-cols-4 gap-1.5">
                  {presets.map((p) => {
                    const diff = Math.min(Math.abs(a - p.deg), 360 - Math.abs(a - p.deg));
                    const active = diff < 2;
                    return (
                      <button
                        key={p.deg}
                        type="button"
                        onClick={() => goToPreset(p.deg)}
                        className={`py-2 px-1 rounded-xl text-[9px] font-black uppercase tracking-tight border transition-all active:scale-95 ${
                          active
                            ? 'bg-sky-600 border-sky-400 text-white'
                            : 'bg-[#252c3c] border-[#3a445a] text-slate-200 hover:bg-[#323b50]'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>

                {/* Slider */}
                <div className="bg-[#12151e] border border-[#272e3d] rounded-xl p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-300">
                    <span>Ajuste Fino (P1)</span>
                    <span className="text-orange-400">{a.toFixed(1).replace('.', ',')}°</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    step="0.5"
                    value={a}
                    onChange={handleSliderChange}
                    className="w-full accent-sky-400"
                  />
                </div>

                {/* Animation toggles */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={toggleSequence}
                    className="py-2 rounded-xl text-[10px] font-black uppercase tracking-wider bg-[#252c3c] border border-[#3a445a] text-slate-100 hover:bg-[#323b50] active:scale-95 transition-all"
                  >
                    {mode === 'sequence' ? 'Pausar Posições' : 'Animar Posições'}
                  </button>
                  <button
                    type="button"
                    onClick={toggleSpin}
                    className="py-2 rounded-xl text-[10px] font-black uppercase tracking-wider bg-[#252c3c] border border-[#3a445a] text-slate-100 hover:bg-[#323b50] active:scale-95 transition-all"
                  >
                    {mode === 'spin' ? 'Pausar Giro 360°' : 'Girar 360°'}
                  </button>
                </div>
              </>
            )}

            {/* Footer actions */}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-11 rounded-2xl border border-[#3a445a] text-slate-300 text-xs font-black uppercase tracking-widest hover:bg-white/5 active:scale-95 transition-all"
              >
                {readOnly ? 'Fechar' : 'Cancelar'}
              </button>
              {!readOnly && (
                <button
                  type="button"
                  onClick={handleConfirmSave}
                  className="flex-1 h-11 rounded-2xl bg-primary text-black text-xs font-black uppercase tracking-widest hover:brightness-110 active:scale-95 transition-all shadow-lg shadow-primary/20"
                >
                  Salvar Posição
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
