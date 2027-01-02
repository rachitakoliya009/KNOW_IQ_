import React, { useEffect, useState } from 'react';
import { QuestionType } from '../types/knowiq';

interface CueMeta {
  label: string;
  accent: string;
  bg: string;
  icon: React.ReactNode;
}

function getCueMeta(type: QuestionType): CueMeta {
  switch (type) {
    case 'MEMORY_GRID':
      return {
        label: 'Watch & tap',
        accent: '#5B3CF5',
        bg: 'rgba(91, 60, 245, 0.11)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <rect x="3" y="3" width="6" height="6" rx="1.8" fill="#5B3CF5" />
            <rect x="11" y="3" width="6" height="6" rx="1.8" fill="currentColor" opacity="0.22" />
            <rect x="19" y="3" width="6" height="6" rx="1.8" fill="currentColor" opacity="0.22" />
            <rect x="3" y="11" width="6" height="6" rx="1.8" fill="currentColor" opacity="0.22" />
            <rect x="11" y="11" width="6" height="6" rx="1.8" fill="#7F63FF" />
            <rect x="19" y="11" width="6" height="6" rx="1.8" fill="currentColor" opacity="0.22" />
            <rect x="3" y="19" width="6" height="6" rx="1.8" fill="currentColor" opacity="0.22" />
            <rect x="11" y="19" width="6" height="6" rx="1.8" fill="currentColor" opacity="0.22" />
            <rect x="19" y="19" width="6" height="6" rx="1.8" fill="#5B3CF5" />
          </svg>
        ),
      };
    case 'CHIMP_TEST':
      return {
        label: 'Tap 1 → N',
        accent: '#0D9488',
        bg: 'rgba(13, 148, 136, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <rect x="3" y="4" width="9" height="9" rx="2.5" fill="#0D9488" />
            <text x="7.5" y="11" textAnchor="middle" fill="#fff" fontSize="7" fontWeight="800">1</text>
            <rect x="16" y="4" width="9" height="9" rx="2.5" fill="#14B8A6" opacity="0.55" />
            <text x="20.5" y="11" textAnchor="middle" fill="#fff" fontSize="7" fontWeight="800">2</text>
            <rect x="9.5" y="15.5" width="9" height="9" rx="2.5" fill="#0F766E" opacity="0.8" />
            <text x="14" y="22.5" textAnchor="middle" fill="#fff" fontSize="7" fontWeight="800">3</text>
          </svg>
        ),
      };
    case 'DIGIT_SPAN':
      return {
        label: 'Watch digits',
        accent: '#2563EB',
        bg: 'rgba(37, 99, 235, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <rect x="3" y="5" width="22" height="18" rx="4" stroke="#2563EB" strokeWidth="2.2" />
            <text x="14" y="18" textAnchor="middle" fill="#2563EB" fontSize="11" fontWeight="800">74</text>
          </svg>
        ),
      };
    case 'DOMINO_SEQUENCE':
      return {
        label: 'Find pattern',
        accent: '#D97706',
        bg: 'rgba(217, 119, 6, 0.11)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <rect x="8" y="2.5" width="12" height="23" rx="3" fill="var(--kq-surface)" stroke="#D97706" strokeWidth="2" />
            <line x1="9.5" y1="14" x2="18.5" y2="14" stroke="#D97706" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
            <circle cx="14" cy="8.2" r="2" fill="#D97706" />
            <circle cx="11.5" cy="18.5" r="1.6" fill="#D97706" />
            <circle cx="16.5" cy="21" r="1.6" fill="#D97706" />
          </svg>
        ),
      };
    case 'NUMBER_MATRIX':
      return {
        label: 'Solve rule',
        accent: '#7C3AED',
        bg: 'rgba(124, 58, 237, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <rect x="3" y="3" width="10" height="10" rx="2.5" stroke="#7C3AED" strokeWidth="2" />
            <text x="8" y="10.5" textAnchor="middle" fill="#7C3AED" fontSize="7" fontWeight="800">+</text>
            <rect x="15" y="3" width="10" height="10" rx="2.5" stroke="#7C3AED" strokeWidth="2" />
            <text x="20" y="10.5" textAnchor="middle" fill="#7C3AED" fontSize="7" fontWeight="800">×</text>
            <rect x="3" y="15" width="10" height="10" rx="2.5" stroke="#7C3AED" strokeWidth="2" />
            <text x="8" y="22.5" textAnchor="middle" fill="#7C3AED" fontSize="7" fontWeight="800">−</text>
            <rect x="15" y="15" width="10" height="10" rx="2.5" fill="#7C3AED" />
            <text x="20" y="22.5" textAnchor="middle" fill="#fff" fontSize="7.5" fontWeight="800">?</text>
          </svg>
        ),
      };
    case 'SYMBOL_ALGEBRA':
      return {
        label: 'Find value',
        accent: '#E11D48',
        bg: 'rgba(225, 29, 72, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <circle cx="8" cy="14" r="5" fill="#6D3DF5" />
            <text x="16.5" y="17" textAnchor="middle" fill="currentColor" fontSize="9" fontWeight="800">=</text>
            <polygon points="22.5,8.5 27,18.5 18,18.5" fill="#D97706" />
          </svg>
        ),
      };
    case 'FEATURE_MATCH':
      return {
        label: 'Spot diff',
        accent: '#059669',
        bg: 'rgba(5, 150, 105, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <rect x="2.5" y="6" width="9" height="16" rx="2" stroke="#059669" strokeWidth="2" />
            <rect x="16.5" y="6" width="9" height="16" rx="2" stroke="#059669" strokeWidth="2" />
            <circle cx="7" cy="14" r="2.2" fill="#059669" />
            <circle cx="21" cy="14" r="2.2" fill="#E11D48" />
          </svg>
        ),
      };
    case 'CUBE_NET':
      return {
        label: 'Fold in mind',
        accent: '#5B3CF5',
        bg: 'rgba(91, 60, 245, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <polygon points="14,3 24,8.5 14,14 4,8.5" fill="#8B5CF6" />
            <polygon points="4,8.5 14,14 14,25 4,19.5" fill="#5B3CF5" />
            <polygon points="24,8.5 14,14 14,25 24,19.5" fill="#3B0764" />
          </svg>
        ),
      };
    case 'PATTERN_MATRIX':
      return {
        label: 'Missing tile',
        accent: '#6D3DF5',
        bg: 'rgba(109, 61, 245, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <circle cx="8" cy="8" r="3.5" fill="#6D3DF5" />
            <rect x="16.5" y="4.5" width="7" height="7" rx="1.5" fill="#0D9488" />
            <polygon points="8,16.5 12,23.5 4,23.5" fill="#D97706" />
            <rect x="16.5" y="16.5" width="7" height="7" rx="1.5" stroke="#6D3DF5" strokeWidth="2" strokeDasharray="2 2" />
          </svg>
        ),
      };
    case 'ROTATION_CHOICE':
      return {
        label: 'Rotate match',
        accent: '#0D9488',
        bg: 'rgba(13, 148, 136, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <path d="M21 14a7 7 0 1 1-2-4.9" stroke="#0D9488" strokeWidth="2.3" strokeLinecap="round" />
            <path d="M19 4.5v5h5" stroke="#0D9488" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      };
    case 'PAPER_FOLD':
      return {
        label: 'Unfold holes',
        accent: '#B45309',
        bg: 'rgba(180, 83, 9, 0.11)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <rect x="4" y="4" width="20" height="20" rx="3.5" fill="var(--kq-surface)" stroke="#D97706" strokeWidth="2" />
            <line x1="14" y1="4.5" x2="14" y2="23.5" stroke="#D97706" strokeWidth="1.4" strokeDasharray="2 2" opacity="0.7" />
            <circle cx="9" cy="10.5" r="2.2" fill="#D97706" />
            <circle cx="19" cy="10.5" r="2.2" fill="#D97706" opacity="0.4" />
          </svg>
        ),
      };
    case 'GEAR_TRAIN':
      return {
        label: 'Gear spin',
        accent: '#D97706',
        bg: 'rgba(217, 119, 6, 0.11)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <path d="M10.5 6.5v2M10.5 19.5v2M3 14h2M16 14h2M5.2 8.7l1.4 1.4M14.4 17.9l1.4 1.4M15.8 8.7l-1.4 1.4M6.6 17.9l-1.4 1.4" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
            <circle cx="10.5" cy="14" r="4.8" fill="var(--kq-surface)" stroke="#D97706" strokeWidth="2" />
            <circle cx="10.5" cy="14" r="1.8" fill="#D97706" />
            <path d="M20.5 8.8v1.6M20.5 17.6v1.6M16.5 14h1.6M24.5 14h1.6" stroke="#0D9488" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="20.5" cy="14" r="3.4" fill="var(--kq-surface)" stroke="#0D9488" strokeWidth="1.9" />
            <circle cx="20.5" cy="14" r="1.2" fill="#0D9488" />
          </svg>
        ),
      };
    case 'SWITCH_CODE':
      return {
        label: 'Trace code',
        accent: '#0891B2',
        bg: 'rgba(8, 145, 178, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <circle cx="6" cy="7" r="2.5" fill="#06B6D4" />
            <circle cx="22" cy="7" r="2.5" fill="#F59E0B" />
            <path d="M6 9.5 C6 15, 22 13, 22 18.5" stroke="#06B6D4" strokeWidth="2" />
            <path d="M22 9.5 C22 15, 6 13, 6 18.5" stroke="#F59E0B" strokeWidth="2" />
            <circle cx="6" cy="21" r="2.5" fill="#F59E0B" />
            <circle cx="22" cy="21" r="2.5" fill="#06B6D4" />
          </svg>
        ),
      };
    case 'CORSI_SPAN':
      return {
        label: 'Light order',
        accent: '#0D9488',
        bg: 'rgba(13, 148, 136, 0.14)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <rect x="4" y="4" width="9" height="9" rx="2.5" fill="#14B8A6" />
            <rect x="15" y="4" width="9" height="9" rx="2.5" fill="#0F766E" opacity="0.3" />
            <rect x="4" y="15" width="9" height="9" rx="2.5" fill="#0F766E" opacity="0.3" />
            <rect x="15" y="15" width="9" height="9" rx="2.5" fill="#2DD4BF" />
          </svg>
        ),
      };
    case 'SPATIAL_ADDITION':
      return {
        label: 'Overlap rule',
        accent: '#2563EB',
        bg: 'rgba(37, 99, 235, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <circle cx="11" cy="14" r="6" fill="#3B82F6" opacity="0.75" />
            <circle cx="17" cy="14" r="6" fill="#F59E0B" opacity="0.75" />
          </svg>
        ),
      };
    case 'FLANKER_ARROWS':
      return {
        label: 'Center arrow',
        accent: '#D97706',
        bg: 'rgba(217, 119, 6, 0.14)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <path d="M5 14h4M23 14h-4" stroke="currentColor" strokeWidth="2" opacity="0.4" strokeLinecap="round" />
            <path d="M11 14h6m0 0-3-3.5m3 3.5-3 3.5" stroke="#D97706" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
      };
    case 'GO_NOGO':
      return {
        label: 'Tap green',
        accent: '#059669',
        bg: 'rgba(5, 150, 105, 0.14)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <circle cx="10" cy="14" r="6" fill="#10B981" />
            <rect x="17" y="9" width="8" height="10" rx="2" fill="#E11D48" />
          </svg>
        ),
      };
    case 'TOWER_OF_LONDON':
      return {
        label: 'Match stack',
        accent: '#92400E',
        bg: 'rgba(146, 64, 14, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <line x1="8" y1="6" x2="8" y2="23" stroke="#92400E" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="18" y1="11" x2="18" y2="23" stroke="#92400E" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="4" y1="23" x2="24" y2="23" stroke="#78350F" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="8" cy="19" r="3.4" fill="#EF4444" />
            <circle cx="8" cy="12" r="3.4" fill="#3B82F6" />
            <circle cx="18" cy="19" r="3.4" fill="#10B981" />
          </svg>
        ),
      };
    case 'TRAIL_MAKING':
      return {
        label: '1 → A → 2',
        accent: '#4F46E5',
        bg: 'rgba(79, 70, 229, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <path d="M7 18 L14 8 L21 19" stroke="#6366F1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="7" cy="18" r="3.5" fill="#4F46E5" />
            <circle cx="14" cy="8" r="3.5" fill="#0D9488" />
            <circle cx="21" cy="19" r="3.5" fill="#4F46E5" />
          </svg>
        ),
      };
    case 'VISUAL_NBACK':
      return {
        label: 'Match N back',
        accent: '#7C3AED',
        bg: 'rgba(124, 58, 237, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <rect x="4" y="6" width="12" height="12" rx="3" fill="#7C3AED" opacity="0.35" />
            <rect x="12" y="10" width="12" height="12" rx="3" fill="#7C3AED" />
          </svg>
        ),
      };
    case 'WATER_LEVEL':
      return {
        label: 'Flat water',
        accent: '#0891B2',
        bg: 'rgba(8, 145, 178, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <g transform="rotate(22 14 14)">
              <rect x="8" y="5" width="12" height="18" rx="2.5" stroke="#0E7490" strokeWidth="2" />
            </g>
            <line x1="6" y1="16" x2="22" y2="16" stroke="#06B6D4" strokeWidth="2.8" strokeLinecap="round" />
          </svg>
        ),
      };
    default:
      return {
        label: 'Quick logic',
        accent: '#6D3DF5',
        bg: 'rgba(109, 61, 245, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <path d="M15 3 6 15h7l-1 10 10-12h-7l0-10Z" fill="#6D3DF5" />
          </svg>
        ),
      };
  }
}

/**
 * Calm, compositor-only icon cue that settles gently so every puzzle type communicates instantly with zero visual bounce.
 */
export const QuestionMotionCue: React.FC<{
  questionId: string;
  questionType: QuestionType;
  reducedMotion?: boolean;
}> = ({ questionId, questionType, reducedMotion = false }) => {
  const [animating, setAnimating] = useState(!reducedMotion);
  const meta = getCueMeta(questionType);

  useEffect(() => {
    if (reducedMotion) {
      setAnimating(false);
      return;
    }
    setAnimating(true);
    const t = window.setTimeout(() => setAnimating(false), 620);
    return () => window.clearTimeout(t);
  }, [questionId, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="inline-flex items-center gap-2 px-2.5 py-1 rounded-xl border transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] select-none"
      style={{
        background: meta.bg,
        borderColor: animating ? `${meta.accent}55` : `${meta.accent}22`,
        color: meta.accent,
        transform: animating ? 'scale(1.02)' : 'scale(1)',
      }}
    >
      <span
        className="transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] inline-flex"
        style={{ transform: animating ? 'translateY(-1px) scale(1.06)' : 'translateY(0) scale(1)' }}
      >
        {meta.icon}
      </span>
      <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">{meta.label}</span>
    </div>
  );
};

export function getSoftTimerTargetMs(
  type: QuestionType,
  difficultyLevel: number,
  ageMode?: string
): number {
  const base =
    type === 'CHIMP_TEST' ||
    type === 'DIGIT_SPAN' ||
    type === 'MEMORY_GRID' ||
    type === 'CORSI_SPAN' ||
    type === 'SPATIAL_ADDITION' ||
    type === 'VISUAL_NBACK'
      ? 24000
      : type === 'CUBE_NET' ||
          type === 'LOGIC_DEDUCTION' ||
          type === 'TOWER_OF_LONDON' ||
          type === 'SWITCH_CODE' ||
          type === 'PAPER_FOLD'
        ? 30000
        : type === 'STROOP_SPRINT' ||
            type === 'FEATURE_MATCH' ||
            type === 'FLANKER_ARROWS' ||
            type === 'GO_NOGO' ||
            type === 'TRAIL_MAKING'
          ? 18000
          : 22000;
  const ageMultiplier =
    ageMode === 'explorer' || ageMode === 'tiny' || ageMode === 'little'
      ? 1.8
      : ageMode === 'comfort'
        ? 1.6
        : 1.0;
  return Math.round((base + Math.max(0, difficultyLevel - 2) * 3500) * ageMultiplier);
}

/**
 * Calm, non-punishing optional bonus pace ribbon (Teal -> Violet -> Soft Slate, never red).
 * Animated exclusively on the GPU via transform: scaleX() to avoid layout jitter and panic cues.
 */
export const SoftFocusTimerBar: React.FC<{
  questionId: string;
  targetMs: number;
  paused: boolean;
  onTickFocus?: (inWindow: boolean) => void;
}> = ({ questionId, targetMs, paused, onTickFocus }) => {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    setElapsedMs(0);
    onTickFocus?.(true);
  }, [questionId, targetMs]);

  useEffect(() => {
    if (paused) return;
    const start = Date.now() - elapsedMs;
    const id = window.setInterval(() => {
      const next = Math.min(targetMs, Date.now() - start);
      setElapsedMs(next);
      onTickFocus?.(next < targetMs);
    }, 160);
    return () => window.clearInterval(id);
  }, [paused, targetMs, questionId]);

  const fracLeft = Math.max(0, Math.min(1, (targetMs - elapsedMs) / Math.max(1, targetMs)));
  const inBonusWindow = fracLeft > 0;
  const barBackground =
    fracLeft > 0.35
      ? 'linear-gradient(90deg, #0D9488 0%, #5B3CF5 100%)'
      : 'linear-gradient(90deg, #7F63FF 0%, #94A3B8 100%)';

  return (
    <div className="flex items-center gap-2.5">
      <div
        className="h-1.5 flex-1 rounded-full bg-[var(--kq-bg)] border border-[var(--kq-border)]/65 shadow-[inset_0_1px_2px_rgba(20,21,26,0.05)] overflow-hidden"
        role="progressbar"
        aria-label="Optional focus bonus pace"
        aria-valuenow={Math.round(fracLeft * 100)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className="h-full w-full rounded-full origin-left transition-transform duration-150 ease-linear"
          style={{
            transform: `scaleX(${fracLeft})`,
            background: barBackground,
            opacity: inBonusWindow ? 1 : 0.25,
          }}
        />
      </div>
      <span
        className="text-[10px] font-bold tracking-tight tabular-nums whitespace-nowrap transition-opacity duration-300"
        style={{
          color: inBonusWindow ? 'var(--kq-teal-ink)' : 'var(--kq-muted)',
          opacity: inBonusWindow ? 0.92 : 0.45,
        }}
      >
        {inBonusWindow ? '+Bonus' : 'Calm'}
      </span>
    </div>
  );
};
