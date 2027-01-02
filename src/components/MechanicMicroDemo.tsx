import React from 'react';
import { X } from 'lucide-react';
import { QuestionItem } from '../types/knowiq';

export type MechanicDemoKey =
  | 'tap_pair'
  | 'balance_add'
  | 'path_trace'
  | 'logic_grid'
  | 'group_sort'
  | 'memory_flash'
  | 'order_seq'
  | 'rotate_pick'
  | 'rule_switch'
  | 'symbol_scan'
  | 'sentence_build';

export function resolveMechanicDemoKey(item: QuestionItem): MechanicDemoKey | null {
  const kind = item.visualPayload?.kind;
  if (kind === 'Pairs') return 'tap_pair';
  if (kind === 'BalanceScale') return 'balance_add';
  if (kind === 'PathTrace') return 'path_trace';
  if (kind === 'LogicDeduction') return 'logic_grid';
  if (kind === 'GroupSort') return 'group_sort';
  if (kind === 'MemoryGrid') return 'memory_flash';
  if (kind === 'Sequence') return 'order_seq';
  if (kind === 'PolyominoRotation' || kind === 'Object3DChallenge') return 'rotate_pick';
  if (kind === 'RuleSwitch' || kind === 'StroopSprint') return 'rule_switch';
  if (kind === 'SymbolSearch') return 'symbol_scan';
  if (kind === 'SentenceBuild') return 'sentence_build';
  return null;
}

const DEMO_SHORT_LABEL: Record<MechanicDemoKey, string> = {
  tap_pair: 'Tap a pair to link',
  balance_add: 'Tap chips to balance',
  path_trace: 'Trace steps, tap finish',
  logic_grid: 'Tap cells to place ✓',
  group_sort: 'Pick 4 matching tiles',
  memory_flash: 'Watch, then tap tiles',
  order_seq: 'Tap in order',
  rotate_pick: 'Spin or match shape',
  rule_switch: 'Match active rule',
  symbol_scan: 'Spot all matches',
  sentence_build: 'Tap words in order',
};

/**
 * Compact, silent, compositor-only micro-demo shown only on a player's first encounter
 * with an interactive puzzle mechanic. Zero paragraphs; auto-dismisses on first tap.
 */
export const MechanicMicroDemo: React.FC<{
  mechanicKey: MechanicDemoKey;
  reducedMotion?: boolean;
  onDismiss: () => void;
}> = ({ mechanicKey, reducedMotion = false, onDismiss }) => {
  const animClass = reducedMotion ? '' : 'kq-demo-pulse';

  return (
    <div
      role="note"
      aria-label={DEMO_SHORT_LABEL[mechanicKey]}
      onClick={onDismiss}
      className="kq-panel-fade flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-[var(--kq-accent-soft)] border border-[var(--kq-accent)]/25 cursor-pointer select-none"
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Silent SVG gesture sketch */}
        <div className="w-14 h-9 rounded-lg bg-[var(--kq-surface)] border border-[var(--kq-border)] flex items-center justify-center shrink-0 overflow-hidden">
          {mechanicKey === 'tap_pair' && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              <rect x="4" y="6" width="14" height="10" rx="3" fill="var(--kq-accent)" opacity="0.25" />
              <rect x="38" y="20" width="14" height="10" rx="3" fill="var(--kq-accent)" opacity="0.25" />
              <path
                d="M18 11 C 28 11, 28 25, 38 25"
                fill="none"
                stroke="var(--kq-accent)"
                strokeWidth="2"
                strokeDasharray="3 2"
                className={reducedMotion ? '' : 'kq-demo-slide'}
              />
              <circle cx="11" cy="11" r="3" fill="var(--kq-accent)" className={animClass} />
              <circle cx="45" cy="25" r="3" fill="var(--kq-accent)" className={animClass} />
            </svg>
          )}

          {mechanicKey === 'balance_add' && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              <line x1="28" y1="8" x2="28" y2="30" stroke="var(--kq-muted)" strokeWidth="2" />
              <g className={reducedMotion ? '' : 'kq-demo-tilt'}>
                <line x1="10" y1="14" x2="46" y2="14" stroke="var(--kq-accent)" strokeWidth="2.5" strokeLinecap="round" />
                <rect x="7" y="14" width="12" height="6" rx="2" fill="var(--kq-accent)" opacity="0.7" />
                <rect x="37" y="8" width="12" height="6" rx="2" fill="#D97706" className={animClass} />
              </g>
            </svg>
          )}

          {mechanicKey === 'path_trace' && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              <circle cx="11" cy="26" r="3.2" fill="#0D9488" />
              <path
                d="M14 26 H28 V10 H41"
                fill="none"
                stroke="var(--kq-accent)"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="4 2.5"
                className={reducedMotion ? '' : 'kq-demo-slide'}
              />
              <path d="M39 7 L45 10 L39 13 Z" fill="var(--kq-accent)" className={animClass} />
            </svg>
          )}

          {mechanicKey === 'logic_grid' && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              <rect x="13" y="4" width="13" height="12" rx="2.5" fill="var(--kq-surface-tint)" stroke="var(--kq-border)" strokeWidth="1.2" />
              <rect x="30" y="4" width="13" height="12" rx="2.5" fill="rgba(91,60,245,0.14)" stroke="var(--kq-accent)" strokeWidth="1.4" />
              <path d="M33.5 10 L35.8 12.2 L39.8 7.8" fill="none" stroke="var(--kq-accent)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={animClass} />
              <rect x="13" y="20" width="13" height="12" rx="2.5" fill="var(--kq-surface-tint)" stroke="var(--kq-border)" strokeWidth="1.2" />
              <path d="M17.5 24 L21.5 28 M21.5 24 L17.5 28" fill="none" stroke="var(--kq-muted)" strokeWidth="1.5" strokeLinecap="round" />
              <rect x="30" y="20" width="13" height="12" rx="2.5" fill="var(--kq-surface-tint)" stroke="var(--kq-border)" strokeWidth="1.2" />
            </svg>
          )}

          {mechanicKey === 'memory_flash' && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              {[0, 1, 2].map((col) =>
                [0, 1].map((row) => {
                  const lit = (col === 0 && row === 0) || (col === 2 && row === 1);
                  return (
                    <rect
                      key={`${col}-${row}`}
                      x={9 + col * 14}
                      y={6 + row * 13}
                      width="10"
                      height="10"
                      rx="2.6"
                      fill={lit ? '#5B3CF5' : 'var(--kq-border)'}
                      opacity={lit ? 0.95 : 0.4}
                      className={lit && !reducedMotion ? 'kq-demo-pulse' : ''}
                    />
                  );
                })
              )}
            </svg>
          )}

          {mechanicKey === 'group_sort' && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              <rect x="7" y="6" width="42" height="24" rx="6" fill="rgba(91,60,245,0.08)" stroke="var(--kq-accent)" strokeWidth="1.2" strokeDasharray="3 2" />
              <rect x="12" y="10" width="14" height="7" rx="2" fill="#5B3CF5" className={animClass} />
              <rect x="30" y="10" width="14" height="7" rx="2" fill="#5B3CF5" opacity="0.8" />
              <rect x="12" y="19" width="14" height="7" rx="2" fill="#5B3CF5" opacity="0.8" />
              <rect x="30" y="19" width="14" height="7" rx="2" fill="#5B3CF5" className={animClass} />
            </svg>
          )}

          {mechanicKey === 'symbol_scan' && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              <circle cx="12" cy="18" r="4.2" fill="var(--kq-border)" opacity="0.85" />
              <circle cx="44" cy="18" r="4.2" fill="var(--kq-border)" opacity="0.85" />
              <circle cx="28" cy="18" r="9.5" fill="none" stroke="#0D9488" strokeWidth="1.8" className={animClass} />
              <polygon points="28,12.5 33.5,18 28,23.5 22.5,18" fill="#0D9488" />
            </svg>
          )}

          {mechanicKey === 'order_seq' && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              <rect x="5" y="18" width="13" height="11" rx="3" fill="#0D9488" opacity="0.55" />
              <rect x="21.5" y="12.5" width="13" height="16.5" rx="3" fill="#5B3CF5" opacity="0.78" />
              <rect x="38" y="7" width="13" height="22" rx="3" fill="#5B3CF5" className={animClass} />
              <text x="11.5" y="26" textAnchor="middle" fill="#fff" fontSize="6.5" fontWeight="800">1</text>
              <text x="28" y="23.5" textAnchor="middle" fill="#fff" fontSize="6.5" fontWeight="800">2</text>
              <text x="44.5" y="20.5" textAnchor="middle" fill="#fff" fontSize="6.5" fontWeight="800">3</text>
            </svg>
          )}

          {mechanicKey === 'sentence_build' && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              <line x1="6" y1="26" x2="50" y2="26" stroke="var(--kq-border)" strokeWidth="2" strokeLinecap="round" />
              <rect x="6" y="11" width="12" height="9" rx="2.5" fill="#5B3CF5" />
              <rect x="21" y="11" width="15" height="9" rx="2.5" fill="#0D9488" />
              <rect x="39" y="11" width="11" height="9" rx="2.5" fill="none" stroke="var(--kq-accent)" strokeWidth="1.5" strokeDasharray="2.5 2" className={animClass} />
            </svg>
          )}

          {mechanicKey === 'rotate_pick' && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              <path d="M18 11 A12 12 0 0 1 38 11" fill="none" stroke="#0D9488" strokeWidth="1.8" strokeLinecap="round" />
              <path d="M36 7 L40 12 L34.5 13" fill="none" stroke="#0D9488" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <g className={reducedMotion ? '' : 'kq-demo-spin'} style={{ transformOrigin: '28px 20px' }}>
                <path d="M23 14 H30 V20 H34 V26 H23 Z" fill="#5B3CF5" stroke="rgba(255,255,255,0.4)" strokeWidth="0.9" />
              </g>
            </svg>
          )}

          {mechanicKey === 'rule_switch' && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              <rect x="8" y="10" width="40" height="16" rx="8" fill="rgba(91,60,245,0.12)" stroke="var(--kq-accent)" strokeWidth="1.4" />
              <circle cx="17" cy="18" r="5" fill="#5B3CF5" className={animClass} />
              <rect x="34" y="13.5" width="9" height="9" rx="2.2" fill="#D97706" opacity="0.7" />
              <path d="M25.5 15 L29 18 L25.5 21" fill="none" stroke="var(--kq-accent)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>

        <span className="text-xs font-semibold text-[var(--kq-accent-ink)] truncate">
          {DEMO_SHORT_LABEL[mechanicKey]}
        </span>
      </div>

      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onDismiss();
        }}
        className="w-7 h-7 rounded-lg flex items-center justify-center text-[var(--kq-accent-ink)] hover:bg-[var(--kq-accent)]/15 shrink-0"
        aria-label="Got it"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
