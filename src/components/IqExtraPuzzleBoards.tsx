import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Eye,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import { QuestionItem } from '../types/knowiq';

/* -------------------------------------------------------------------------- */
/* Shared tactile shape & gear math helpers                                   */
/* -------------------------------------------------------------------------- */

function buildGearPath(teeth: number, outerR: number, innerR: number, holeR: number): string {
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.42;
    const a3 = a0 + step * 0.64;
    const a4 = a0 + step * 0.84;
    const c = (r: number, a: number) => `${(50 + Math.cos(a) * r).toFixed(2)},${(50 + Math.sin(a) * r).toFixed(2)}`;
    pts.push(i === 0 ? `M ${c(innerR, a0)}` : `L ${c(innerR, a0)}`);
    pts.push(`L ${c(innerR, a1)}`);
    pts.push(`L ${c(outerR, a2)}`);
    pts.push(`L ${c(outerR, a3)}`);
    pts.push(`L ${c(innerR, a4)}`);
  }
  pts.push('Z');
  // Center bore cutout (even-odd)
  pts.push(
    `M 50 ${(50 - holeR).toFixed(2)} A ${holeR} ${holeR} 0 1 0 50 ${(50 + holeR).toFixed(2)} A ${holeR} ${holeR} 0 1 0 50 ${(50 - holeR).toFixed(2)} Z`
  );
  return pts.join(' ');
}

const GEAR_PALETTES = {
  brass: { hi: '#FDE68A', mid: '#D97706', lo: '#78350F', rim: '#FEF3C7' },
  copper: { hi: '#FDBA74', mid: '#C2410C', lo: '#7C2D12', rim: '#FFEDD5' },
  steel: { hi: '#E2E8F0', mid: '#64748B', lo: '#1E293B', rim: '#F8FAFC' },
  teal: { hi: '#99F6E4', mid: '#0D9488', lo: '#115E59', rim: '#CCFBF1' },
  cobalt: { hi: '#BFDBFE', mid: '#2563EB', lo: '#1E3A8A', rim: '#DBEAFE' },
} as const;

const BALL_STYLES: Record<string, { hi: string; mid: string; lo: string; label: string }> = {
  R: { hi: '#FDA4AF', mid: '#E11D48', lo: '#881337', label: 'Ruby' },
  G: { hi: '#99F6E4', mid: '#0D9488', lo: '#115E59', label: 'Emerald' },
  B: { hi: '#BFDBFE', mid: '#2563EB', lo: '#1E3A8A', label: 'Cobalt' },
};

const GlossyTokenSvg: React.FC<{
  shape: 'circle' | 'square' | 'triangle' | 'diamond';
  colorHex: string;
  size?: number;
}> = ({ shape, colorHex, size = 34 }) => {
  const gId = `gtok_${shape}_${colorHex.replace('#', '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className="drop-shadow-md">
      <defs>
        <radialGradient id={gId} cx="32%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.72" />
          <stop offset="35%" stopColor={colorHex} stopOpacity="1" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.38" />
        </radialGradient>
      </defs>
      {shape === 'circle' && (
        <>
          <circle cx="20" cy="20" r="15" fill={`url(#${gId})`} />
          <ellipse cx="14.5" cy="13" rx="4.5" ry="2.6" fill="#fff" opacity="0.58" transform="rotate(-24 14.5 13)" />
        </>
      )}
      {shape === 'square' && (
        <>
          <rect x="6" y="6" width="28" height="28" rx="7" fill={`url(#${gId})`} />
          <rect x="10" y="9.5" width="14" height="3.2" rx="1.6" fill="#fff" opacity="0.48" />
        </>
      )}
      {shape === 'triangle' && (
        <>
          <polygon points="20,4 36,34 4,34" fill={`url(#${gId})`} stroke={colorHex} strokeWidth="1.5" strokeLinejoin="round" />
          <line x1="17" y1="12" x2="11" y2="25" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" opacity="0.52" />
        </>
      )}
      {shape === 'diamond' && (
        <>
          <polygon points="20,3 37,20 20,37 3,20" fill={`url(#${gId})`} />
          <polygon points="20,6 28,15 20,17 12,15" fill="#fff" opacity="0.38" />
        </>
      )}
    </svg>
  );
};

/* -------------------------------------------------------------------------- */
/* 1. Paper Folding & Hole Punch Board (Real Ivory Origami Texture)           */
/* -------------------------------------------------------------------------- */

export const PaperFoldBoard: React.FC<{
  question: QuestionItem;
  folds: ('right_half' | 'left_half' | 'bottom_half' | 'top_half')[];
  foldedPunches: [number, number][];
  optionHoleSets: number[][];
  selectedIndex: number | null;
  disabled: boolean;
  onSelect: (idx: number) => void;
}> = ({ question, folds, foldedPunches, optionHoleSets, selectedIndex, disabled, onSelect }) => {
  const renderSheet = (holes: number[], size = 72) => (
    <svg width={size} height={size} viewBox="0 0 80 80" className="drop-shadow-md kq-paper-pop">
      <defs>
        <linearGradient id="paper_ivory" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="55%" stopColor="#F5F0E3" />
          <stop offset="100%" stopColor="#E6DCC6" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="72" height="72" rx="6" fill="url(#paper_ivory)" stroke="#CBD5E1" strokeWidth="1.5" />
      <line x1="40" y1="6" x2="40" y2="74" stroke="#94A3B8" strokeWidth="1" strokeDasharray="3 3" opacity="0.65" />
      <line x1="6" y1="40" x2="74" y2="40" stroke="#94A3B8" strokeWidth="1" strokeDasharray="3 3" opacity="0.65" />
      {holes.map((idx) => {
        const r = Math.floor(idx / 4);
        const c = idx % 4;
        const cx = 13 + c * 18;
        const cy = 13 + r * 18;
        return (
          <g key={idx}>
            <circle cx={cx} cy={cy + 0.9} r="5.6" fill="rgba(15,23,42,0.22)" />
            <circle cx={cx} cy={cy} r="5" fill="#1E293B" stroke="#475569" strokeWidth="1" />
          </g>
        );
      })}
    </svg>
  );

  // Step-by-step folding diagram showing active folded region
  const activeR = (stepIdx: number) => {
    let minR = 0, maxR = 3, minC = 0, maxC = 3;
    for (let i = 0; i <= stepIdx; i++) {
      const f = folds[i];
      if (f === 'right_half') minC = 2;
      if (f === 'left_half') maxC = 1;
      if (f === 'bottom_half') minR = 2;
      if (f === 'top_half') maxR = 1;
    }
    return { minR, maxR, minC, maxC };
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 p-4 rounded-2xl bg-gradient-to-br from-amber-500/10 via-[var(--kq-surface-tint)] to-indigo-500/8 border border-[var(--kq-border)]">
        {/* Step 0: Blank unfolded sheet */}
        <svg width={64} height={64} viewBox="0 0 80 80" className="drop-shadow-sm">
          <rect x="4" y="4" width="72" height="72" rx="6" fill="#FFFDF7" stroke="#94A3B8" strokeWidth="1.5" />
          <line x1="40" y1="6" x2="40" y2="74" stroke="#CBD5E1" strokeDasharray="3 3" />
          <line x1="6" y1="40" x2="74" y2="40" stroke="#CBD5E1" strokeDasharray="3 3" />
        </svg>

        {folds.map((f, sIdx) => {
          const box = activeR(sIdx);
          const isFinal = sIdx === folds.length - 1;
          const x = 4 + box.minC * 18;
          const y = 4 + box.minR * 18;
          const w = (box.maxC - box.minC + 1) * 18;
          const h = (box.maxR - box.minR + 1) * 18;
          return (
            <React.Fragment key={sIdx}>
              <ArrowRight className="w-4 h-4 text-amber-600 shrink-0" />
              <div className="flex flex-col items-center gap-1">
                <svg width={68} height={68} viewBox="0 0 80 80" className="drop-shadow-md kq-paper-pop">
                  {/* Ghost unfolded silhouette */}
                  <rect x="4" y="4" width="72" height="72" rx="6" fill="rgba(148,163,184,0.12)" stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="3 3" />
                  {/* Active folded paper layer */}
                  <rect x={x} y={y} width={w} height={h} rx="4" fill="#FFFDF7" stroke="#64748B" strokeWidth="1.8" />
                  <rect x={x} y={y} width={w} height={h} rx="4" fill="rgba(217,119,6,0.08)" />
                  {/* Punch marker on final folded sheet */}
                  {isFinal &&
                    foldedPunches.map(([pr, pc], pi) => (
                      <circle
                        key={pi}
                        cx={13 + pc * 18}
                        cy={13 + pr * 18}
                        r="5.2"
                        fill="#E11D48"
                        stroke="#FFFFFF"
                        strokeWidth="1.6"
                      />
                    ))}
                </svg>
                <span className="text-[10px] font-bold text-[var(--kq-muted)]">
                  {f === 'right_half' ? 'Fold →' : f === 'left_half' ? 'Fold ←' : f === 'bottom_half' ? 'Fold ↓' : 'Fold ↑'}
                </span>
              </div>
            </React.Fragment>
          );
        })}
      </div>

      <div
        className={`grid gap-2.5 ${
          optionHoleSets.length === 3
            ? 'grid-cols-3'
            : optionHoleSets.length === 5
              ? 'grid-cols-3 sm:grid-cols-5'
              : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
        {optionHoleSets.map((holes, idx) => {
          const selected = selectedIndex === idx;
          const isCorrect = disabled && idx === question.correctIndex;
          const isWrong = disabled && selected && idx !== question.correctIndex;
          return (
            <button
              key={idx}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(idx)}
              aria-label={`Sheet ${String.fromCharCode(65 + idx)}`}
              className={`min-h-[104px] p-2.5 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 relative transition-all cursor-pointer disabled:cursor-default ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-500/12'
                  : isWrong
                    ? 'border-amber-500 bg-amber-500/12'
                    : selected
                      ? 'border-[#6D3DF5] bg-[#6D3DF5]/12 shadow-md -translate-y-0.5'
                      : 'border-[var(--kq-border)] bg-[var(--kq-surface)] hover:border-[#6D3DF5]/60'
              }`}
            >
              <span className="absolute top-1.5 left-2 text-[11px] font-bold text-[var(--kq-muted)]">
                {String.fromCharCode(65 + idx)}
              </span>
              {renderSheet(holes, 64)}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Real-Life Brushed Metal Gear Train Board                                */
/* -------------------------------------------------------------------------- */

export const GearTrainBoard: React.FC<{
  question: QuestionItem;
  gears: {
    teeth: number;
    color: 'brass' | 'copper' | 'steel' | 'teal' | 'cobalt';
    direction: 'cw' | 'ccw';
  }[];
  driverDir: 'cw' | 'ccw';
  selectedIndex: number | null;
  disabled: boolean;
  onSelect: (idx: number) => void;
}> = ({ question, gears, driverDir, selectedIndex, disabled, onSelect }) => {
  return (
    <div className="space-y-4">
      {/* Brushed mechanical housing */}
      <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 border border-slate-700 shadow-inner overflow-x-auto">
        <div className="flex items-center justify-center gap-0 min-w-fit mx-auto py-2">
          {gears.map((g, idx) => {
            const pal = GEAR_PALETTES[g.color];
            const isDriver = idx === 0;
            const isLast = idx === gears.length - 1;
            const size = g.teeth >= 16 ? 94 : g.teeth >= 12 ? 80 : 66;
            const path = buildGearPath(g.teeth, 44, 34, 10);
            const gId = `gear_grad_${idx}_${g.color}`;
            const spinClass =
              isDriver || disabled
                ? g.direction === 'cw'
                  ? 'kq-gear-cw'
                  : 'kq-gear-ccw'
                : '';
            const spinDuration = `${((g.teeth / 10) * 4.2).toFixed(2)}s`;

            return (
              <div
                key={idx}
                className="relative flex flex-col items-center shrink-0"
                style={{ marginLeft: idx === 0 ? 0 : -10 }}
              >
                <div className="relative">
                  <svg width={size} height={size} viewBox="0 0 100 100" className="drop-shadow-lg">
                    <defs>
                      <radialGradient id={gId} cx="35%" cy="30%" r="70%">
                        <stop offset="0%" stopColor={pal.hi} />
                        <stop offset="52%" stopColor={pal.mid} />
                        <stop offset="100%" stopColor={pal.lo} />
                      </radialGradient>
                    </defs>
                    <g
                      className={spinClass}
                      style={{ animationDuration: spinDuration }}
                    >
                      <path
                        d={path}
                        fill={`url(#${gId})`}
                        fillRule="evenodd"
                        stroke={pal.rim}
                        strokeWidth="1.2"
                      />
                      <circle cx="50" cy="50" r="21" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="2.5" strokeDasharray="7 5" />
                      {/* Reference spoke dot so rotation is crystal clear */}
                      <circle cx="50" cy="24" r="3.4" fill="#FFFFFF" opacity="0.85" />
                    </g>
                    {/* Stationary center bolt */}
                    <circle cx="50" cy="50" r="7.5" fill="#1E293B" stroke={pal.rim} strokeWidth="1.8" />
                    <circle cx="50" cy="50" r="2.8" fill={pal.hi} />
                  </svg>
                  {isDriver && (
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-amber-500 text-[#111318] text-[10px] font-black flex items-center gap-0.5 shadow">
                      {driverDir === 'cw' ? <RotateCw className="w-3 h-3" /> : <RotateCcw className="w-3 h-3" />}
                    </div>
                  )}
                  {isLast && !disabled && (
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#6D3DF5] text-white text-[11px] font-black flex items-center justify-center shadow">
                      ?
                    </div>
                  )}
                </div>
                <span className="mt-1 text-[10px] font-bold text-slate-300 tabular-nums">
                  {g.teeth}T
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className={`grid gap-2.5 ${question.options.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {question.options.map((opt, idx) => {
          const selected = selectedIndex === idx;
          const isCorrect = disabled && idx === question.correctIndex;
          const isWrong = disabled && selected && idx !== question.correctIndex;
          return (
            <button
              key={idx}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(idx)}
              className={`min-h-[52px] px-3 rounded-2xl border-2 font-bold text-sm transition-all cursor-pointer disabled:cursor-default ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-500/14 text-emerald-700 dark:text-emerald-300'
                  : isWrong
                    ? 'border-amber-500 bg-amber-500/14 text-amber-700 dark:text-amber-300'
                    : selected
                      ? 'border-[#6D3DF5] bg-[#6D3DF5] text-white shadow-md'
                      : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:border-[#6D3DF5]/60'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Symbol Pipe / Code Switch Board (Aon cut-e Fiber Optic Hub)             */
/* -------------------------------------------------------------------------- */

export const SwitchCodeBoard: React.FC<{
  question: QuestionItem;
  inputTokens: { shape: 'circle' | 'square' | 'triangle' | 'diamond'; colorHex: string; label: string }[];
  outputOrder: number[];
  codeOptions: string[];
  selectedIndex: number | null;
  disabled: boolean;
  onSelect: (idx: number) => void;
}> = ({ question, inputTokens, outputOrder, codeOptions, selectedIndex, disabled, onSelect }) => {
  const slotX = [45, 115, 185, 255];
  return (
    <div className="space-y-4">
      <div className="kq-puzzle-display p-3.5 rounded-2xl border border-slate-700 max-w-[340px] mx-auto space-y-2">
        <p className="text-[10px] font-bold tracking-widest text-slate-300">INPUT</p>
        {/* Input row numbered 1..4 */}
        <div className="grid grid-cols-4 gap-2 text-center">
          {inputTokens.map((tok, i) => (
            <div key={i} className="flex flex-col items-center gap-1">
              <span className="text-[11px] font-black text-slate-400 tabular-nums">{i + 1}</span>
              <div className="kq-puzzle-socket w-12 h-12 rounded-xl border border-slate-600/70 flex items-center justify-center">
                <GlossyTokenSvg shape={tok.shape} colorHex={tok.colorHex} size={36} />
              </div>
            </div>
          ))}
        </div>

        {/* Fiber optic shuffle hub */}
        <svg viewBox="0 0 300 44" className="w-full h-11 overflow-visible">
          {outputOrder.map((srcIdx, outIdx) => {
            const x1 = slotX[srcIdx];
            const x2 = slotX[outIdx];
            const col = disabled ? inputTokens[srcIdx].colorHex : '#64748B';
            return (
              <g key={outIdx}>
                <path
                  d={`M ${x1} 2 C ${x1} 22, ${x2} 22, ${x2} 42`}
                  fill="none"
                  stroke={col}
                  strokeWidth={disabled ? '2.8' : '2'}
                  opacity={disabled ? 0.92 : 0.42}
                  className={disabled ? 'kq-fiber-pulse' : ''}
                />
              </g>
            );
          })}
          {!disabled && (
            <rect x="92" y="11" width="116" height="22" rx="8" fill="#1E293B" stroke="#7C3AED" strokeWidth="1.5" />
          )}
          {!disabled && (
            <text x="150" y="26" textAnchor="middle" fill="#DDD6FE" fontSize="11" fontWeight="800" letterSpacing="2">
              ? ? ? ?
            </text>
          )}
        </svg>

        {/* Output row */}
        <p className="text-[10px] font-bold tracking-widest text-slate-300">OUTPUT</p>
        <div className="grid grid-cols-4 gap-2 text-center">
          {outputOrder.map((srcIdx, outIdx) => {
            const tok = inputTokens[srcIdx];
            return (
              <div key={outIdx} className="flex flex-col items-center">
                <div className="kq-puzzle-socket w-12 h-12 rounded-xl border border-violet-400/50 flex items-center justify-center">
                  <GlossyTokenSvg shape={tok.shape} colorHex={tok.colorHex} size={36} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className={`grid gap-2.5 ${codeOptions.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
        {codeOptions.map((code, idx) => {
          const selected = selectedIndex === idx;
          const isCorrect = disabled && idx === question.correctIndex;
          const isWrong = disabled && selected && idx !== question.correctIndex;
          return (
            <button
              key={idx}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(idx)}
              className={`min-h-[52px] rounded-2xl border-2 font-mono text-lg font-black tracking-[0.28em] tabular-nums transition-all cursor-pointer disabled:cursor-default ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-500/14 text-emerald-700 dark:text-emerald-300'
                  : isWrong
                    ? 'border-amber-500 bg-amber-500/14 text-amber-700 dark:text-amber-300'
                    : selected
                      ? 'border-[#6D3DF5] bg-[#6D3DF5] text-white shadow-md'
                      : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:border-[#6D3DF5]/60'
              }`}
            >
              {code}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Corsi / Simon Arcade Light Sequence Board                               */
/* -------------------------------------------------------------------------- */

export const CorsiSpanBoard: React.FC<{
  questionId: string;
  gridSize: number;
  sequence: number[];
  reverse: boolean;
  stepMillis: number;
  tapped: number[];
  disabled: boolean;
  onChange: (next: number[]) => void;
}> = ({ questionId, gridSize, sequence, reverse, stepMillis, tapped, disabled, onChange }) => {
  const [phase, setPhase] = useState<'playing' | 'input'>('playing');
  const [litCell, setLitCell] = useState<number | null>(null);
  const [peeksLeft, setPeeksLeft] = useState(1);
  const [playNonce, setPlayNonce] = useState(0);

  useEffect(() => {
    setPeeksLeft(1);
  }, [questionId]);

  useEffect(() => {
    if (disabled) {
      setPhase('input');
      setLitCell(null);
      return;
    }
    setPhase('playing');
    setLitCell(sequence[0]);
    let idx = 0;
    const id = window.setInterval(() => {
      idx += 1;
      if (idx >= sequence.length) {
        window.clearInterval(id);
        setLitCell(null);
        setPhase('input');
      } else {
        setLitCell(sequence[idx]);
      }
    }, stepMillis);
    return () => window.clearInterval(id);
  }, [questionId, playNonce, sequence, stepMillis, disabled]);

  const expected = reverse ? [...sequence].reverse() : sequence;
  const total = gridSize * gridSize;

  return (
    <div className="space-y-3 flex flex-col items-center">
      <div className="w-full max-w-[272px] flex items-center justify-between text-xs font-bold text-[var(--kq-muted)]">
        <span className="tabular-nums">
          {phase === 'playing'
            ? 'Watch light order...'
            : `${reverse ? 'Reverse' : 'Order'}: ${tapped.length} / ${sequence.length}`}
        </span>
        {phase === 'input' && !disabled && (
          <div className="flex items-center gap-1.5">
            {tapped.length > 0 && (
              <button
                type="button"
                onClick={() => onChange([])}
                className="px-2 py-0.5 rounded-lg bg-[var(--kq-surface-tint)] text-[var(--kq-muted)] cursor-pointer"
              >
                Clear
              </button>
            )}
            <button
              type="button"
              disabled={peeksLeft <= 0}
              onClick={() => {
                if (peeksLeft <= 0) return;
                setPeeksLeft((p) => p - 1);
                setPlayNonce((n) => n + 1);
              }}
              className="px-2 py-0.5 rounded-lg bg-[var(--kq-surface-tint)] text-[#6D3DF5] dark:text-violet-300 disabled:opacity-45 flex items-center gap-1 cursor-pointer"
            >
              <Eye className="w-3 h-3" /> Replay ({peeksLeft})
            </button>
          </div>
        )}
      </div>

      <div
        className="grid gap-2.5 p-3 rounded-2xl bg-slate-900 border border-slate-700 shadow-inner w-full max-w-[280px]"
        style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: total }, (_, idx) => {
          const isLit = litCell === idx;
          const tapPos = tapped.indexOf(idx);
          const expPos = expected.indexOf(idx);
          const isCorrectHit = disabled && tapPos !== -1 && tapPos === expPos;
          const isWrongHit = disabled && tapPos !== -1 && tapPos !== expPos;

          return (
            <button
              key={idx}
              type="button"
              disabled={disabled || phase === 'playing' || tapPos !== -1}
              onClick={() => onChange([...tapped, idx])}
              aria-label={`Light pad ${idx + 1}`}
              className={`aspect-square rounded-xl border-2 relative font-display text-lg font-extrabold flex items-center justify-center transition-all cursor-pointer disabled:cursor-default ${
                isCorrectHit
                  ? 'bg-emerald-500 border-emerald-200 text-white shadow-lg'
                  : isWrongHit
                    ? 'bg-rose-500/80 border-rose-200 text-white'
                    : isLit
                      ? 'bg-gradient-to-br from-amber-300 via-teal-400 to-violet-500 border-white shadow-[0_0_24px_rgba(45,212,191,0.85)] scale-105'
                      : tapPos !== -1
                        ? 'bg-violet-600/80 border-violet-300 text-white scale-95'
                        : 'bg-slate-800 border-slate-600/80 hover:border-teal-400/70'
              }`}
            >
              {isLit && (
                <span className="absolute inset-0 rounded-xl border-2 border-teal-200 kq-pad-ripple pointer-events-none" />
              )}
              {disabled && expPos !== -1 ? expPos + 1 : tapPos !== -1 ? tapPos + 1 : ''}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Spatial Addition Board (WAIS-5 Polarized Glass Overlap)                 */
/* -------------------------------------------------------------------------- */

export const SpatialAdditionBoard: React.FC<{
  questionId: string;
  gridSize: number;
  gridA: { index: number; color: 'blue' | 'amber' }[];
  gridB: { index: number; color: 'blue' | 'amber' }[];
  expectedIndices: number[];
  selected: number[];
  disabled: boolean;
  onChange: (next: number[]) => void;
}> = ({ questionId, gridSize, gridA, gridB, expectedIndices, selected, disabled, onChange }) => {
  const [phase, setPhase] = useState<'A' | 'B' | 'input'>('A');
  const [playNonce, setPlayNonce] = useState(0);

  useEffect(() => {
    if (disabled) {
      setPhase('input');
      return;
    }
    setPhase('A');
    const t1 = window.setTimeout(() => setPhase('B'), 1150);
    const t2 = window.setTimeout(() => setPhase('input'), 2350);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [questionId, playNonce, disabled]);

  const mapA = new Map(gridA.map((d) => [d.index, d.color]));
  const mapB = new Map(gridB.map((d) => [d.index, d.color]));
  const total = gridSize * gridSize;

  return (
    <div className="space-y-3 flex flex-col items-center">
      <div className="w-full max-w-[272px] flex items-center justify-between text-xs font-bold text-[var(--kq-muted)]">
        <span className={phase === 'A' ? 'text-[#2563EB]' : phase === 'B' ? 'text-amber-600' : ''}>
          {phase === 'A' ? 'Flash 1 of 2' : phase === 'B' ? 'Flash 2 of 2' : `Selected ${selected.length} / ${expectedIndices.length}`}
        </span>
        {phase === 'input' && !disabled && (
          <button
            type="button"
            onClick={() => setPlayNonce((n) => n + 1)}
            className="px-2 py-0.5 rounded-lg bg-[var(--kq-surface-tint)] text-[#6D3DF5] dark:text-violet-300 flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-3 h-3" /> Replay
          </button>
        )}
      </div>

      <div
        className="grid gap-2 p-3 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] w-full max-w-[272px]"
        style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: total }, (_, idx) => {
          const dotColor = phase === 'A' ? mapA.get(idx) : phase === 'B' ? mapB.get(idx) : undefined;
          const isPicked = selected.includes(idx);
          const isExpected = expectedIndices.includes(idx);
          const isHit = disabled && isExpected && isPicked;
          const isMiss = disabled && isExpected && !isPicked;
          const isWrong = disabled && !isExpected && isPicked;

          return (
            <button
              key={idx}
              type="button"
              disabled={disabled || phase !== 'input'}
              onClick={() => {
                const next = isPicked ? selected.filter((x) => x !== idx) : [...selected, idx];
                onChange(next);
              }}
              aria-label={`Grid tile ${idx + 1}`}
              className={`aspect-square rounded-xl border-2 flex items-center justify-center transition-all cursor-pointer disabled:cursor-default ${
                isHit
                  ? 'bg-emerald-500/20 border-emerald-500'
                  : isMiss
                    ? 'bg-amber-400/25 border-amber-500'
                    : isWrong
                      ? 'bg-rose-500/20 border-rose-500'
                      : isPicked && phase === 'input'
                        ? 'bg-[#6D3DF5]/18 border-[#6D3DF5]'
                        : 'bg-[var(--kq-surface)] border-[var(--kq-border)] hover:border-[#6D3DF5]/60'
              }`}
            >
              {dotColor && (
                <span
                  className="w-8 h-8 rounded-full shadow-md kq-target-spring"
                  style={{
                    background:
                      dotColor === 'blue'
                        ? 'radial-gradient(circle at 32% 28%, #BFDBFE 0%, #2563EB 55%, #1E3A8A 100%)'
                        : 'radial-gradient(circle at 32% 28%, #FDE68A 0%, #D97706 55%, #78350F 100%)',
                  }}
                />
              )}
              {!dotColor && phase === 'input' && isPicked && !disabled && (
                <Check className="w-5 h-5 text-[#6D3DF5] dark:text-violet-300" />
              )}
              {disabled && isHit && <Check className="w-5 h-5 text-emerald-600" />}
              {disabled && isWrong && <X className="w-5 h-5 text-rose-600" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. Flanker Arrows (Cockpit Attention Strip)                                */
/* -------------------------------------------------------------------------- */

export const FlankerArrowsBoard: React.FC<{
  question: QuestionItem;
  arrows: ('left' | 'right' | 'up' | 'down')[];
  selectedIndex: number | null;
  disabled: boolean;
  onSelect: (idx: number) => void;
}> = ({ question, arrows, selectedIndex, disabled, onSelect }) => {
  const renderArrow = (dir: 'left' | 'right' | 'up' | 'down', isCenter: boolean) => {
    const cls = isCenter ? 'w-10 h-10 text-amber-300' : 'w-8 h-8 text-slate-400';
    if (dir === 'left') return <ArrowLeft className={cls} strokeWidth={2.8} />;
    if (dir === 'right') return <ArrowRight className={cls} strokeWidth={2.8} />;
    if (dir === 'up') return <ArrowUp className={cls} strokeWidth={2.8} />;
    return <ArrowDown className={cls} strokeWidth={2.8} />;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center gap-2 sm:gap-3 py-6 px-3 rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-slate-700 shadow-inner">
        {arrows.map((dir, i) => (
          <div
            key={i}
            className={`w-12 h-14 sm:w-14 sm:h-16 rounded-xl flex items-center justify-center kq-target-spring ${
              i === 2
                ? 'bg-amber-500/18 border-2 border-amber-400/70 shadow-[0_0_18px_rgba(245,158,11,0.35)]'
                : 'bg-slate-800/70 border border-slate-700'
            }`}
          >
            {renderArrow(dir, i === 2)}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-md mx-auto">
        {question.options.map((opt, idx) => {
          const selected = selectedIndex === idx;
          const isCorrect = disabled && idx === question.correctIndex;
          const isWrong = disabled && selected && idx !== question.correctIndex;
          return (
            <button
              key={idx}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(idx)}
              className={`min-h-[52px] rounded-2xl border-2 font-bold text-sm transition-all cursor-pointer disabled:cursor-default ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-500/14 text-emerald-700 dark:text-emerald-300'
                  : isWrong
                    ? 'border-amber-500 bg-amber-500/14 text-amber-700 dark:text-amber-300'
                    : selected
                      ? 'border-[#6D3DF5] bg-[#6D3DF5] text-white shadow-md'
                      : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:border-[#6D3DF5]/60'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. Go / No-Go Arcade Impulse Reflex Board                                  */
/* -------------------------------------------------------------------------- */

export const GoNoGoBoard: React.FC<{
  questionId: string;
  trials: { shape: 'circle' | 'square' | 'triangle' | 'diamond'; colorHex: string; isGo: boolean; label: string }[];
  stepMillis: number;
  resultScore: string;
  disabled: boolean;
  onComplete: (scoreStr: string) => void;
}> = ({ questionId, trials, stepMillis, resultScore, disabled, onComplete }) => {
  const [phase, setPhase] = useState<'ready' | 'running' | 'done'>('ready');
  const [trialIdx, setTrialIdx] = useState(0);
  const [tappedCurrent, setTappedCurrent] = useState(false);
  const hitsRef = useRef(0);
  const falseAlarmsRef = useRef(0);
  const tappedRef = useRef(false);

  useEffect(() => {
    setPhase(disabled ? 'done' : 'ready');
    setTrialIdx(0);
    setTappedCurrent(false);
    hitsRef.current = 0;
    falseAlarmsRef.current = 0;
    tappedRef.current = false;
  }, [questionId, disabled]);

  useEffect(() => {
    if (phase !== 'running') return;
    tappedRef.current = false;
    setTappedCurrent(false);

    const id = window.setTimeout(() => {
      if (trialIdx + 1 >= trials.length) {
        setPhase('done');
        onComplete(`${hitsRef.current}/${falseAlarmsRef.current}`);
      } else {
        setTrialIdx((t) => t + 1);
      }
    }, stepMillis);
    return () => window.clearTimeout(id);
  }, [phase, trialIdx, trials.length, stepMillis, onComplete]);

  const current = trials[trialIdx];

  return (
    <div className="space-y-4 flex flex-col items-center">
      <div className="w-full max-w-[290px] h-48 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 border border-slate-700 shadow-inner flex flex-col items-center justify-center gap-3 relative overflow-hidden">
        {phase === 'ready' && (
          <button
            type="button"
            onClick={() => setPhase('running')}
            className="px-6 py-3 rounded-2xl bg-teal-500 hover:bg-teal-400 text-white font-display text-lg font-extrabold shadow-lg active:scale-95 transition-all cursor-pointer"
          >
            Start Burst
          </button>
        )}

        {phase === 'running' && current && (
          <button
            type="button"
            onClick={() => {
              if (tappedRef.current) return;
              tappedRef.current = true;
              setTappedCurrent(true);
              if (current.isGo) hitsRef.current += 1;
              else falseAlarmsRef.current += 1;
            }}
            className={`w-28 h-28 flex items-center justify-center kq-target-spring transition-transform active:scale-90 cursor-pointer ${
              tappedCurrent ? 'opacity-65 scale-90' : ''
            }`}
            aria-label={current.isGo ? 'Tap GO circle' : 'Do not tap STOP square'}
          >
            <GlossyTokenSvg shape={current.shape} colorHex={current.colorHex} size={96} />
          </button>
        )}

        {phase === 'done' && (
          <div className="text-center space-y-1">
            <div className="font-display text-2xl font-black text-white tabular-nums">
              {resultScore || `${hitsRef.current}/${falseAlarmsRef.current}`}
            </div>
            <div className="text-xs font-bold text-slate-300">GO Hits / STOP Slips</div>
          </div>
        )}

        {phase === 'running' && (
          <div className="absolute bottom-3 flex items-center gap-1.5">
            {trials.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === trialIdx ? 'w-5 bg-teal-400' : i < trialIdx ? 'w-2 bg-slate-400' : 'w-2 bg-slate-700'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 8. Tower of London (Walnut Wood + Brass Pegs + Glossy Spheres!)            */
/* -------------------------------------------------------------------------- */

export const TowerOfLondonBoard: React.FC<{
  questionId: string;
  capacities: [number, number, number];
  startPegs: string[][];
  goalPegs: string[][];
  minMoves: number;
  valueKey: string;
  disabled: boolean;
  onChange: (pegsKey: string, moves: number) => void;
}> = ({ questionId, capacities, startPegs, goalPegs, minMoves, disabled, onChange }) => {
  const [pegs, setPegs] = useState<string[][]>(startPegs.map((p) => [...p]));
  const [selectedPeg, setSelectedPeg] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);

  useEffect(() => {
    setPegs(startPegs.map((p) => [...p]));
    setSelectedPeg(null);
    setMoves(0);
    onChange(startPegs.map((p) => p.join('')).join('|'), 0);
  }, [questionId]);

  const handlePegTap = (pegIdx: number) => {
    if (disabled) return;
    if (selectedPeg === null) {
      if (pegs[pegIdx].length > 0) setSelectedPeg(pegIdx);
      return;
    }
    if (selectedPeg === pegIdx) {
      setSelectedPeg(null);
      return;
    }
    if (pegs[pegIdx].length >= capacities[pegIdx]) {
      setSelectedPeg(null);
      return;
    }
    const next = pegs.map((p) => [...p]);
    const ball = next[selectedPeg].pop()!;
    next[pegIdx].push(ball);
    const nextMoves = moves + 1;
    setPegs(next);
    setMoves(nextMoves);
    setSelectedPeg(null);
    onChange(next.map((p) => p.join('')).join('|'), nextMoves);
  };

  const renderBall = (colorCode: string, size = 32, bounced = false) => {
    const st = BALL_STYLES[colorCode] ?? BALL_STYLES.B;
    return (
      <div
        className={`rounded-full shadow-lg border border-white/30 ${bounced ? 'kq-ball-bounce' : ''}`}
        style={{
          width: size,
          height: size,
          background: `radial-gradient(circle at 32% 26%, ${st.hi} 0%, ${st.mid} 48%, ${st.lo} 100%)`,
        }}
      />
    );
  };

  return (
    <div className="space-y-4 max-w-[380px] mx-auto">
      {/* Mini Goal Frame */}
      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)]">
        <span className="text-xs font-bold text-[var(--kq-muted)]">Goal · {minMoves} moves</span>
        <div className="flex items-end gap-3 h-14 px-3 pb-1 rounded-xl bg-amber-950/15 dark:bg-black/25">
          {goalPegs.map((col, pi) => (
            <div key={pi} className="w-5 flex flex-col-reverse items-center gap-0.5 relative">
              <div
                className="w-1 rounded-t bg-amber-700/70 absolute bottom-0"
                style={{ height: capacities[pi] * 14 + 4 }}
              />
              {col.map((c, bi) => (
                <div key={bi} className="relative z-10">
                  {renderBall(c, 13)}
                </div>
              ))}
            </div>
          ))}
        </div>
        <span className="text-xs font-bold tabular-nums text-[#6D3DF5] dark:text-violet-300">
          Moves: {moves}
        </span>
      </div>

      {/* Main Walnut & Brass Interactive Stand */}
      <div className="pt-5 pb-3 px-4 rounded-2xl bg-gradient-to-b from-amber-50/70 to-amber-100/60 dark:from-slate-900 dark:to-slate-800 border border-[var(--kq-border)] shadow-inner">
        <div className="grid grid-cols-3 gap-3 items-end h-[132px]">
          {pegs.map((col, pi) => {
            const isLifted = selectedPeg === pi;
            const pegHeight = capacities[pi] * 34 + 12;
            return (
              <button
                key={pi}
                type="button"
                disabled={disabled}
                onClick={() => handlePegTap(pi)}
                aria-label={`Peg ${pi + 1}`}
                className={`h-full flex flex-col-reverse items-center pb-0 relative rounded-xl transition-all cursor-pointer disabled:cursor-default ${
                  isLifted ? 'bg-[#6D3DF5]/10 ring-2 ring-[#6D3DF5]/60' : 'hover:bg-amber-900/5'
                }`}
              >
                {/* Brushed brass peg rod */}
                <div
                  className="w-2.5 rounded-t-full absolute bottom-0 shadow-sm"
                  style={{
                    height: pegHeight,
                    background: 'linear-gradient(90deg, #92400E 0%, #FDE68A 48%, #B45309 100%)',
                  }}
                />
                {col.map((c, bi) => {
                  const topBall = bi === col.length - 1;
                  return (
                    <div
                      key={`${pi}_${bi}_${c}`}
                      className="relative z-10 mb-0.5 transition-transform duration-200"
                      style={{ transform: isLifted && topBall ? 'translateY(-16px)' : undefined }}
                    >
                      {renderBall(c, 32, topBall && moves > 0)}
                    </div>
                  );
                })}
              </button>
            );
          })}
        </div>
        {/* Polished Walnut Wooden Base */}
        <div
          className="h-4 rounded-lg mt-0 shadow-md border-t border-amber-300/40"
          style={{
            background: 'linear-gradient(180deg, #7C4A27 0%, #4A2811 55%, #2C1608 100%)',
          }}
        />
      </div>

      {!disabled && moves > 0 && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              setPegs(startPegs.map((p) => [...p]));
              setSelectedPeg(null);
              setMoves(0);
              onChange(startPegs.map((p) => p.join('')).join('|'), 0);
            }}
            className="px-3 py-1 rounded-xl bg-[var(--kq-surface-tint)] text-xs font-bold text-[var(--kq-muted)] flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset pegs
          </button>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 9. Trail Making Constellation Board (1 → A → 2 → B)                        */
/* -------------------------------------------------------------------------- */

export const TrailMakingBoard: React.FC<{
  nodes: { id: string; label: string; x: number; y: number }[];
  expectedOrder: string[];
  tappedLabels: string[];
  disabled: boolean;
  onChange: (next: string[]) => void;
}> = ({ nodes, expectedOrder, tappedLabels, disabled, onChange }) => {
  const byId = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className="space-y-2.5 max-w-[340px] mx-auto">
      <div className="flex items-center justify-between text-xs font-bold text-[var(--kq-muted)]">
        <span className="tabular-nums">Connected {tappedLabels.length} / {expectedOrder.length}</span>
        {!disabled && tappedLabels.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="px-2 py-0.5 rounded-lg bg-[var(--kq-surface-tint)] text-[#6D3DF5] dark:text-violet-300 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      <div className="relative w-full aspect-[4/3] rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 border border-slate-700 shadow-inner overflow-hidden">
        <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
          {tappedLabels.map((lbl, idx) => {
            if (idx === 0) return null;
            const prev = byId.get(tappedLabels[idx - 1]);
            const cur = byId.get(lbl);
            if (!prev || !cur) return null;
            return (
              <line
                key={idx}
                x1={prev.x}
                y1={prev.y}
                x2={cur.x}
                y2={cur.y}
                stroke="#2DD4BF"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.9"
              />
            );
          })}
        </svg>

        {nodes.map((n) => {
          const pos = tappedLabels.indexOf(n.label);
          const isTapped = pos !== -1;
          const isCorrect = disabled && isTapped && expectedOrder[pos] === n.label;
          const isWrong = disabled && isTapped && expectedOrder[pos] !== n.label;

          return (
            <button
              key={n.id}
              type="button"
              disabled={disabled || isTapped}
              onClick={() => onChange([...tappedLabels, n.label])}
              style={{ left: `${n.x}%`, top: `${n.y}%` }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full font-display text-base font-black border-2 transition-all flex items-center justify-center shadow-lg cursor-pointer disabled:cursor-default ${
                isCorrect
                  ? 'bg-emerald-500 border-emerald-200 text-white'
                  : isWrong
                    ? 'bg-rose-500 border-rose-200 text-white'
                    : isTapped
                      ? 'bg-teal-500 border-teal-200 text-white scale-95'
                      : 'bg-slate-800 border-indigo-400/80 text-white hover:scale-110 hover:border-teal-300'
              }`}
            >
              {n.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 10. Visual N-Back Updating Matrix                                          */
/* -------------------------------------------------------------------------- */

export const VisualNBackBoard: React.FC<{
  question: QuestionItem;
  gridSize: number;
  nBack: 1 | 2;
  frames: number[];
  stepMillis: number;
  selectedIndex: number | null;
  disabled: boolean;
  onSelect: (idx: number) => void;
}> = ({ question, gridSize, nBack, frames, stepMillis, selectedIndex, disabled, onSelect }) => {
  const [frameIdx, setFrameIdx] = useState(0);
  const [doneFlash, setDoneFlash] = useState(false);
  const [playNonce, setPlayNonce] = useState(0);

  useEffect(() => {
    if (disabled) {
      setFrameIdx(frames.length - 1);
      setDoneFlash(true);
      return;
    }
    setDoneFlash(false);
    setFrameIdx(0);
    let idx = 0;
    const id = window.setInterval(() => {
      idx += 1;
      if (idx >= frames.length) {
        window.clearInterval(id);
        setDoneFlash(true);
      } else {
        setFrameIdx(idx);
      }
    }, stepMillis);
    return () => window.clearInterval(id);
  }, [question.id, playNonce, frames.length, stepMillis, disabled]);

  const activeCell = doneFlash ? frames[frames.length - 1] : frames[frameIdx];

  return (
    <div className="space-y-4 flex flex-col items-center">
      <div className="w-full max-w-[260px] flex items-center justify-between text-xs font-bold text-[var(--kq-muted)]">
        <span className="tabular-nums">
          {nBack}-Back · Frame {Math.min(frames.length, frameIdx + 1)} / {frames.length}
        </span>
        {doneFlash && !disabled && (
          <button
            type="button"
            onClick={() => setPlayNonce((n) => n + 1)}
            className="px-2 py-0.5 rounded-lg bg-[var(--kq-surface-tint)] text-[#6D3DF5] dark:text-violet-300 flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-3 h-3" /> Replay
          </button>
        )}
      </div>

      <div
        className="grid gap-2 p-2.5 rounded-2xl bg-slate-900 border border-slate-700 w-full max-w-[228px]"
        style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: gridSize * gridSize }, (_, idx) => {
          const isLit = idx === activeCell;
          return (
            <div
              key={idx}
              className={`aspect-square rounded-xl border-2 transition-all duration-150 ${
                isLit
                  ? 'bg-gradient-to-br from-violet-400 to-teal-400 border-white shadow-[0_0_20px_rgba(124,58,237,0.75)] scale-105'
                  : 'bg-slate-800 border-slate-700'
              }`}
            />
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-3 w-full max-w-[290px]">
        {question.options.map((opt, idx) => {
          const selected = selectedIndex === idx;
          const isCorrect = disabled && idx === question.correctIndex;
          const isWrong = disabled && selected && idx !== question.correctIndex;
          return (
            <button
              key={idx}
              type="button"
              disabled={disabled || !doneFlash}
              onClick={() => onSelect(idx)}
              className={`min-h-[52px] rounded-2xl border-2 font-bold text-sm transition-all cursor-pointer disabled:cursor-default ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-500/14 text-emerald-700 dark:text-emerald-300'
                  : isWrong
                    ? 'border-amber-500 bg-amber-500/14 text-amber-700 dark:text-amber-300'
                    : selected
                      ? 'border-[#6D3DF5] bg-[#6D3DF5] text-white shadow-md'
                      : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:border-[#6D3DF5]/60 disabled:opacity-50'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 11. Water Level Tilt Physics (Borosilicate Glass + Turquoise Slosh!)       */
/* -------------------------------------------------------------------------- */

const TiltedJarSvg: React.FC<{
  tiltDeg: number;
  waterAngleDeg: number | null;
  size?: number;
  idPrefix: string;
}> = ({ tiltDeg, waterAngleDeg, size = 78, idPrefix }) => {
  const clipId = `jar_clip_${idPrefix}`;
  const waterGradId = `water_g_${idPrefix}`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="drop-shadow-md">
      <defs>
        <clipPath id={clipId}>
          <rect x="27" y="18" width="46" height="62" rx="8" />
        </clipPath>
        <linearGradient id={waterGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.92" />
          <stop offset="45%" stopColor="#06B6D4" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#0E7490" stopOpacity="0.98" />
        </linearGradient>
      </defs>

      {/* Horizon reference line */}
      <line x1="8" y1="88" x2="92" y2="88" stroke="#94A3B8" strokeWidth="1.4" strokeDasharray="3 3" opacity="0.55" />

      <g transform={`rotate(${tiltDeg} 50 50)`}>
        {/* Liquid inside clipped borosilicate jar */}
        {waterAngleDeg !== null && (
          <g clipPath={`url(#${clipId})`}>
            <g transform={`rotate(${waterAngleDeg} 50 52)`}>
              <g className="kq-water-slosh">
                <rect x="-20" y="52" width="140" height="90" fill={`url(#${waterGradId})`} />
                {/* Glossy meniscus rim */}
                <line x1="-20" y1="52" x2="120" y2="52" stroke="#CFFAFE" strokeWidth="2.8" />
              </g>
            </g>
          </g>
        )}
        {/* Glass body & lid */}
        <rect x="27" y="18" width="46" height="62" rx="8" fill="rgba(224,242,254,0.14)" stroke="#475569" strokeWidth="2.4" />
        <rect x="33" y="12" width="34" height="7" rx="3" fill="#475569" />
        {/* Measurement tick marks */}
        <line x1="30" y1="36" x2="36" y2="36" stroke="#64748B" strokeWidth="1.2" opacity="0.65" />
        <line x1="30" y1="50" x2="38" y2="50" stroke="#64748B" strokeWidth="1.2" opacity="0.65" />
        <line x1="30" y1="64" x2="36" y2="64" stroke="#64748B" strokeWidth="1.2" opacity="0.65" />
        {/* Diagonal window reflection highlight */}
        <line x1="64" y1="24" x2="64" y2="72" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
      </g>
    </svg>
  );
};

export const WaterLevelBoard: React.FC<{
  question: QuestionItem;
  tiltDeg: number;
  optionAnglesDeg: number[];
  selectedIndex: number | null;
  disabled: boolean;
  onSelect: (idx: number) => void;
}> = ({ question, tiltDeg, optionAnglesDeg, selectedIndex, disabled, onSelect }) => (
  <div className="space-y-4">
    <div className="flex flex-col items-center p-4 rounded-2xl bg-gradient-to-br from-cyan-500/10 via-[var(--kq-surface-tint)] to-indigo-500/8 border border-[var(--kq-border)]">
      <TiltedJarSvg
        tiltDeg={tiltDeg}
        waterAngleDeg={disabled ? optionAnglesDeg[question.correctIndex] : null}
        size={104}
        idPrefix={`prompt_${question.id}`}
      />
      <span className="text-[11px] font-bold text-[var(--kq-muted)] mt-1">
        Tilted {Math.abs(tiltDeg)}° {tiltDeg > 0 ? 'right' : 'left'}
      </span>
    </div>

    <div
      className={`grid gap-2.5 ${
        optionAnglesDeg.length === 3
          ? 'grid-cols-3'
          : optionAnglesDeg.length === 5
            ? 'grid-cols-3 sm:grid-cols-5'
            : 'grid-cols-2 sm:grid-cols-4'
      }`}
    >
      {optionAnglesDeg.map((ang, idx) => {
        const selected = selectedIndex === idx;
        const isCorrect = disabled && idx === question.correctIndex;
        const isWrong = disabled && selected && idx !== question.correctIndex;
        return (
          <button
            key={idx}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(idx)}
            aria-label={`Jar ${String.fromCharCode(65 + idx)}`}
            className={`min-h-[106px] p-2 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 relative transition-all cursor-pointer disabled:cursor-default ${
              isCorrect
                ? 'border-emerald-500 bg-emerald-500/12'
                : isWrong
                  ? 'border-amber-500 bg-amber-500/12'
                  : selected
                    ? 'border-[#6D3DF5] bg-[#6D3DF5]/12 shadow-md -translate-y-0.5'
                    : 'border-[var(--kq-border)] bg-[var(--kq-surface)] hover:border-[#6D3DF5]/60'
            }`}
          >
            <span className="absolute top-1.5 left-2 text-[11px] font-bold text-[var(--kq-muted)]">
              {String.fromCharCode(65 + idx)}
            </span>
            <TiltedJarSvg tiltDeg={tiltDeg} waterAngleDeg={ang} size={74} idPrefix={`opt_${question.id}_${idx}`} />
          </button>
        );
      })}
    </div>
  </div>
);
