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

          {(mechanicKey === 'path_trace' || mechanicKey === 'logic_grid' || mechanicKey === 'memory_flash') && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              {[0, 1, 2].map((col) =>
                [0, 1].map((row) => {
                  const active =
                    (col === 0 && row === 0) ||
                    (col === 1 && row === 0) ||
                    (col === 1 && row === 1) ||
                    (col === 2 && row === 1);
                  return (
                    <rect
                      key={`${col}-${row}`}
                      x={9 + col * 14}
                      y={6 + row * 13}
                      width="10"
                      height="10"
                      rx="2.5"
                      fill={active ? 'var(--kq-accent)' : 'var(--kq-border)'}
                      opacity={active ? 0.85 : 0.45}
                      className={active && !reducedMotion ? 'kq-demo-pulse' : ''}
                    />
                  );
                })
              )}
            </svg>
          )}

          {(mechanicKey === 'group_sort' || mechanicKey === 'symbol_scan') && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              <circle cx="14" cy="18" r="5" fill="var(--kq-accent)" className={animClass} />
              <circle cx="28" cy="18" r="5" fill="var(--kq-border)" />
              <circle cx="42" cy="18" r="5" fill="var(--kq-accent)" className={animClass} />
            </svg>
          )}

          {(mechanicKey === 'order_seq' || mechanicKey === 'sentence_build') && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              <rect x="6" y="13" width="12" height="10" rx="3" fill="var(--kq-accent)" opacity="0.4" />
              <rect x="22" y="13" width="12" height="10" rx="3" fill="var(--kq-accent)" opacity="0.7" />
              <rect x="38" y="13" width="12" height="10" rx="3" fill="var(--kq-accent)" className={animClass} />
            </svg>
          )}

          {(mechanicKey === 'rotate_pick' || mechanicKey === 'rule_switch') && (
            <svg viewBox="0 0 56 36" className="w-12 h-8" aria-hidden="true">
              <g className={reducedMotion ? '' : 'kq-demo-spin'} style={{ transformOrigin: '28px 18px' }}>
                <rect x="20" y="10" width="16" height="16" rx="4" fill="none" stroke="var(--kq-accent)" strokeWidth="2.5" />
                <circle cx="28" cy="10" r="2.5" fill="var(--kq-accent)" />
              </g>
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
