import React, { useEffect, useState } from 'react';
import { Check, Lightbulb, Sparkles, Star } from 'lucide-react';
import { KNOWIQ_LOGO_SRC } from './KnowIQBrandMark';

export type QuoExpression =
  | 'WELCOME'
  | 'THINKING'
  | 'CORRECT'
  | 'CELEBRATE'
  | 'ENCOURAGE'
  | 'HINT'
  | 'REST'
  | 'PROUD';

export type QuoAccessoryId =
  | 'classic'
  | 'explorer_hat'
  | 'cyber_visor'
  | 'royal_crown'
  | 'aurora_aura';

export interface QuoAccessorySpec {
  id: QuoAccessoryId;
  name: string;
  costSparks: number;
  ringClass: string;
  accentHex: string;
}

export const QUO_ACCESSORIES: QuoAccessorySpec[] = [
  {
    id: 'classic',
    name: 'Classic Quo',
    costSparks: 0,
    ringClass: 'border-[var(--kq-border)]',
    accentHex: '#6D3DF5',
  },
  {
    id: 'explorer_hat',
    name: 'Explorer Cap',
    costSparks: 15,
    ringClass: 'border-emerald-500',
    accentHex: '#10B981',
  },
  {
    id: 'cyber_visor',
    name: 'Cyber Visor',
    costSparks: 30,
    ringClass: 'border-sky-500',
    accentHex: '#0EA5E9',
  },
  {
    id: 'royal_crown',
    name: 'Polymath Crown',
    costSparks: 45,
    ringClass: 'border-amber-500',
    accentHex: '#D97706',
  },
  {
    id: 'aurora_aura',
    name: 'Aurora Halo',
    costSparks: 65,
    ringClass: 'border-violet-400',
    accentHex: '#8B5CF6',
  },
];

let globalEquippedQuoAccessory: QuoAccessoryId = 'classic';

export function setGlobalQuoAccessory(id?: string): void {
  const valid = QUO_ACCESSORIES.some((a) => a.id === id);
  globalEquippedQuoAccessory = valid ? (id as QuoAccessoryId) : 'classic';
}

const EXPRESSION_IMAGE: Record<QuoExpression, string> = {
  WELCOME: KNOWIQ_LOGO_SRC,
  THINKING: KNOWIQ_LOGO_SRC,
  PROUD: KNOWIQ_LOGO_SRC,
  CORRECT: '/assets/knowiq/img_quo_celebrate.jpg',
  CELEBRATE: '/assets/knowiq/img_quo_celebrate.jpg',
  ENCOURAGE: '/assets/knowiq/img_quo_encourage.jpg',
  HINT: '/assets/knowiq/img_quo_encourage.jpg',
  REST: '/assets/knowiq/img_quo_rest.png',
};

export const QuoMascot: React.FC<{
  expression?: QuoExpression;
  size?: number;
  animate?: boolean;
  accessoryId?: string;
  className?: string;
}> = ({ expression = 'WELCOME', size = 80, animate = true, accessoryId, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const effectiveAccId = (accessoryId || globalEquippedQuoAccessory) as QuoAccessoryId;
  const accSpec = QUO_ACCESSORIES.find((a) => a.id === effectiveAccId) ?? QUO_ACCESSORIES[0];

  const badge = (() => {
    if (expression === 'CORRECT') return <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />;
    if (expression === 'CELEBRATE' || expression === 'PROUD')
      return <Star className="w-3.5 h-3.5 text-white fill-white" />;
    if (expression === 'HINT' || expression === 'ENCOURAGE')
      return <Lightbulb className="w-3.5 h-3.5 text-white" />;
    if (expression === 'WELCOME') return <Sparkles className="w-3.5 h-3.5 text-white" />;
    return null;
  })();

  const radius = Math.round(size * 0.28);

  return (
    <div
      className={`relative shrink-0 select-none ${animate ? 'animate-kq-float' : ''} ${className}`}
      style={{ width: size, height: size }}
      aria-label={`Quo ${expression.toLowerCase()}`}
    >
      {/* Equipped Top Accessory Overlay */}
      {effectiveAccId === 'royal_crown' && size >= 44 && (
        <svg
          viewBox="0 0 40 20"
          className="absolute left-1/2 -translate-x-1/2 z-10 pointer-events-none drop-shadow-sm"
          style={{ top: -Math.round(size * 0.22), width: Math.round(size * 0.56), height: Math.round(size * 0.28) }}
          aria-hidden="true"
        >
          <path
            d="M4 17 L7 5 L15 11 L20 2 L25 11 L33 5 L36 17 Z"
            fill="#F59E0B"
            stroke="#111315"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="11" r="2.2" fill="#FFFFFF" />
        </svg>
      )}
      {effectiveAccId === 'explorer_hat' && size >= 44 && (
        <svg
          viewBox="0 0 48 20"
          className="absolute left-1/2 -translate-x-1/2 z-10 pointer-events-none drop-shadow-sm"
          style={{ top: -Math.round(size * 0.18), width: Math.round(size * 0.68), height: Math.round(size * 0.26) }}
          aria-hidden="true"
        >
          <ellipse cx="24" cy="15" rx="22" ry="4" fill="#5223C9" stroke="#111318" strokeWidth="1.8" />
          <path d="M12 14 C13 4, 35 4, 36 14 Z" fill="#6D3DF5" stroke="#111318" strokeWidth="1.8" />
          <rect x="13" y="11" width="22" height="3" rx="1.5" fill="#FFFFFF" />
        </svg>
      )}
      {effectiveAccId === 'aurora_aura' && size >= 44 && (
        <div
          className="absolute -inset-1.5 rounded-full border-2 border-dashed border-[#6D3DF5]/55 pointer-events-none"
          style={{ borderRadius: radius + 6 }}
          aria-hidden="true"
        />
      )}

      <div
        className={`relative w-full h-full overflow-hidden bg-[#6D3DF5] border-2 ${accSpec.ringClass}`}
        style={{ borderRadius: radius }}
      >
        {!imgFailed ? (
          <img
            src={EXPRESSION_IMAGE[expression]}
            alt={`Quo mascot (${expression.toLowerCase()})`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`w-full h-full object-cover ${
              EXPRESSION_IMAGE[expression] === KNOWIQ_LOGO_SRC ? 'scale-[1.12]' : ''
            }`}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-[#6D3DF5] text-2xl font-display font-bold text-white">
            Q
          </div>
        )}

        {/* Cyber Visor band across upper portrait */}
        {effectiveAccId === 'cyber_visor' && (
          <div
            className="absolute inset-x-1 top-[28%] h-[18%] rounded-full bg-gradient-to-r from-sky-400/80 via-violet-400/75 to-indigo-500/80 border border-white/60 pointer-events-none"
            aria-hidden="true"
          />
        )}
      </div>

      {badge && size >= 52 && (
        <div
          className="absolute -top-1 -right-1 rounded-full bg-[#6D3DF5] border-2 border-[var(--kq-surface)] flex items-center justify-center z-10"
          style={{
            width: Math.max(22, Math.min(30, size * 0.32)),
            height: Math.max(22, Math.min(30, size * 0.32)),
          }}
        >
          {badge}
        </div>
      )}
    </div>
  );
};

export const QuoSpeechBubble: React.FC<{
  message: string;
  expression?: QuoExpression;
  quoSize?: number;
  className?: string;
}> = ({ message, expression = 'WELCOME', quoSize = 68, className = '' }) => {
  return (
    <div className={`flex items-center gap-3.5 ${className}`}>
      <QuoMascot expression={expression} size={quoSize} />
      <div className="flex-1 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] px-4 py-3 shadow-sm">
        <p className="text-sm sm:text-base font-bold text-[var(--kq-text)] leading-snug">{message}</p>
      </div>
    </div>
  );
};

export const InfinitePathQuoRunner: React.FC<{
  caption?: string;
  reduceMotion?: boolean;
}> = ({ caption = 'Path Runner', reduceMotion = false }) => {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    let frame = 0;
    let start: number | null = null;
    const step = (ts: number) => {
      if (start === null) start = ts;
      const elapsed = (ts - start) % 3200;
      setPhase((elapsed / 3200) * Math.PI * 2);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [reduceMotion]);

  const w = 280;
  const h = 140;
  const cx = w / 2;
  const cy = h / 2;
  const a = w * 0.35;

  const pointAt = (t: number) => {
    const sinT = Math.sin(t);
    const cosT = Math.cos(t);
    const denom = 1 + sinT * sinT;
    return {
      x: cx + (a * cosT) / denom,
      y: cy + ((a * sinT * cosT) / denom) * 1.15,
    };
  };

  const pathPoints =
    Array.from({ length: 72 }, (_, i) => {
      const p = pointAt((i / 72) * Math.PI * 2);
      return `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    }).join(' ') + ' Z';

  const runner = pointAt(phase);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative" style={{ width: w, height: h }}>
        <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full overflow-visible">
          <path d={pathPoints} fill="none" stroke="#1E2028" strokeOpacity={0.35} strokeWidth={12} strokeLinecap="round" />
          <path d={pathPoints} fill="none" stroke="#8B5CF6" strokeOpacity={0.9} strokeWidth={4.5} strokeLinecap="round" />
          {[1, 2, 3, 4].map((t) => {
            const p = pointAt(phase - t * 0.25);
            return (
              <circle
                key={t}
                cx={p.x}
                cy={p.y}
                r={Math.max(2, 7 - t * 1.3)}
                fill="#8B5CF6"
                fillOpacity={Math.max(0.15, 0.85 - t * 0.18)}
              />
            );
          })}
        </svg>
        <div
          className="absolute rounded-[24%] overflow-hidden bg-[#6D3DF5] ring-2 ring-white/25"
          style={{
            width: 56,
            height: 56,
            left: runner.x - 28,
            top: runner.y - 28,
          }}
        >
          <img
            src={KNOWIQ_LOGO_SRC}
            alt="KnowIQ Quo Runner"
            className="w-full h-full object-cover scale-[1.12]"
          />
        </div>
      </div>
      {caption && <span className="text-sm font-semibold text-violet-300 tracking-wide">{caption}</span>}
    </div>
  );
};
