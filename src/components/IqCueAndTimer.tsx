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
        accent: '#6D3DF5',
        bg: 'rgba(109, 61, 245, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <rect x="3" y="3" width="6" height="6" rx="1.5" fill="#6D3DF5" className="animate-pulse" />
            <rect x="11" y="3" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.25" />
            <rect x="19" y="3" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.25" />
            <rect x="3" y="11" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.25" />
            <rect x="11" y="11" width="6" height="6" rx="1.5" fill="#8B5CF6" className="animate-pulse" />
            <rect x="19" y="11" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.25" />
            <rect x="3" y="19" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.25" />
            <rect x="11" y="19" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.25" />
            <rect x="19" y="19" width="6" height="6" rx="1.5" fill="#6D3DF5" className="animate-pulse" />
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
        bg: 'rgba(217, 119, 6, 0.12)',
        icon: (
          <svg viewBox="0 0 28 28" className="w-5 h-5" fill="none">
            <rect x="8" y="2.5" width="12" height="23" rx="2.5" fill="#FFFBEB" stroke="#D97706" strokeWidth="2" />
            <line x1="9" y1="14" x2="19" y2="14" stroke="#D97706" strokeWidth="1.5" />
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
 * 1-second animated icon cue so every puzzle type communicates instantly with almost no text.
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
    const t = window.setTimeout(() => setAnimating(false), 1000);
    return () => window.clearTimeout(t);
  }, [questionId, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-xl border transition-all duration-300 select-none ${
        animating ? 'scale-105 shadow-sm' : 'scale-100'
      }`}
      style={{
        background: meta.bg,
        borderColor: animating ? meta.accent : 'transparent',
        color: meta.accent,
      }}
    >
      <span className={animating ? 'animate-bounce' : ''}>{meta.icon}</span>
      <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">{meta.label}</span>
    </div>
  );
};

export function getSoftTimerTargetMs(type: QuestionType, difficultyLevel: number): number {
  const base =
    type === 'CHIMP_TEST' || type === 'DIGIT_SPAN' || type === 'MEMORY_GRID'
      ? 24000
      : type === 'CUBE_NET' || type === 'LOGIC_DEDUCTION'
        ? 30000
        : type === 'STROOP_SPRINT' || type === 'FEATURE_MATCH'
          ? 16000
          : 22000;
  return base + Math.max(0, difficultyLevel - 2) * 3500;
}

/**
 * Calm, non-punishing soft timer bar inspired by modern IQ assessments.
 * Answering before the bar empties earns a subtle +Focus XP bonus; hitting 0 never locks the user.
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
    }, 200);
    return () => window.clearInterval(id);
  }, [paused, targetMs, questionId]);

  const pctLeft = Math.max(0, Math.min(100, ((targetMs - elapsedMs) / targetMs) * 100));
  const barColor =
    pctLeft > 50
      ? 'linear-gradient(90deg, #0D9488 0%, #6D3DF5 100%)'
      : pctLeft > 20
        ? 'linear-gradient(90deg, #6D3DF5 0%, #D97706 100%)'
        : 'linear-gradient(90deg, #D97706 0%, #E11D48 100%)';

  return (
    <div
      className="h-1.5 w-full rounded-full bg-[var(--kq-surface-tint)] overflow-hidden"
      role="progressbar"
      aria-label="Focus bonus timer"
      aria-valuenow={Math.round(pctLeft)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-[width] duration-200 ease-linear"
        style={{ width: `${pctLeft}%`, background: barColor }}
      />
    </div>
  );
};
