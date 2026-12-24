import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Delete, Eye, RotateCcw, X } from 'lucide-react';
import { QuestionItem } from '../types/knowiq';

/* -------------------------------------------------------------------------- */
/* Shared high-craft SVG primitives                                           */
/* -------------------------------------------------------------------------- */

const PIP_LAYOUTS: Record<number, [number, number][]> = {
  0: [],
  1: [[0.5, 0.5]],
  2: [
    [0.24, 0.24],
    [0.76, 0.76],
  ],
  3: [
    [0.24, 0.24],
    [0.5, 0.5],
    [0.76, 0.76],
  ],
  4: [
    [0.24, 0.24],
    [0.76, 0.24],
    [0.24, 0.76],
    [0.76, 0.76],
  ],
  5: [
    [0.24, 0.24],
    [0.76, 0.24],
    [0.5, 0.5],
    [0.24, 0.76],
    [0.76, 0.76],
  ],
  6: [
    [0.24, 0.22],
    [0.76, 0.22],
    [0.24, 0.5],
    [0.76, 0.5],
    [0.24, 0.78],
    [0.76, 0.78],
  ],
};

const PIP_COLORS = [
  '#475569',
  '#2563EB',
  '#0D9488',
  '#7C3AED',
  '#D97706',
  '#E11D48',
  '#111827',
];

const DominoHalfSvg: React.FC<{ value: number; yOffset: number; width: number; height: number }> = ({
  value,
  yOffset,
  width,
  height,
}) => {
  const pips = PIP_LAYOUTS[Math.max(0, Math.min(6, value))] ?? [];
  const color = PIP_COLORS[Math.max(0, Math.min(6, value))];
  const r = Math.max(2.6, width * 0.088);
  return (
    <g>
      {pips.map(([px, py], i) => (
        <g key={i}>
          <circle
            cx={px * width}
            cy={yOffset + py * height + 0.7}
            r={r + 0.35}
            fill="rgba(15,23,42,0.16)"
          />
          <circle cx={px * width} cy={yOffset + py * height} r={r} fill={color} />
          <circle
            cx={px * width - r * 0.28}
            cy={yOffset + py * height - r * 0.28}
            r={r * 0.32}
            fill="rgba(255,255,255,0.55)"
          />
        </g>
      ))}
    </g>
  );
};

export const DominoTileSvg: React.FC<{
  top: number;
  bottom: number;
  size?: 'sm' | 'md' | 'lg';
  mystery?: boolean;
}> = ({ top, bottom, size = 'md', mystery = false }) => {
  const w = size === 'sm' ? 40 : size === 'lg' ? 56 : 48;
  const h = w * 1.92;
  const half = h / 2;
  const gradId = `domino_${size}_${mystery ? 'q' : 'n'}`;

  if (mystery) {
    return (
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="drop-shadow-sm">
        <rect
          x="1.5"
          y="1.5"
          width={w - 3}
          height={h - 3}
          rx={9}
          fill="rgba(109, 61, 245, 0.1)"
          stroke="#6D3DF5"
          strokeWidth="2.2"
          strokeDasharray="4 3"
          className="animate-pulse"
        />
        <text
          x={w / 2}
          y={h / 2 + 7}
          textAnchor="middle"
          fill="#6D3DF5"
          fontSize="22"
          fontWeight="800"
        >
          ?
        </text>
      </svg>
    );
  }

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="drop-shadow-md">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#F8FAFC" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width={w - 2}
        height={h - 2}
        rx={9}
        fill={`url(#${gradId})`}
        stroke="#CBD5E1"
        strokeWidth="1.6"
      />
      <rect
        x="3"
        y="3"
        width={w - 6}
        height={h - 6}
        rx={7}
        fill="none"
        stroke="rgba(255,255,255,0.85)"
        strokeWidth="1"
      />
      <line
        x1="6"
        y1={half}
        x2={w - 6}
        y2={half}
        stroke="#B45309"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.72"
      />
      <circle cx={w / 2} cy={half} r={2} fill="#D97706" />
      <DominoHalfSvg value={top} yOffset={2} width={w} height={half - 3} />
      <DominoHalfSvg value={bottom} yOffset={half + 1} width={w} height={half - 3} />
    </svg>
  );
};

const AlgebraShapeSvg: React.FC<{ symbol: string; colorHex: string; size?: number }> = ({
  symbol,
  colorHex,
  size = 34,
}) => {
  const gId = `alg_${symbol}_${colorHex.replace('#', '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className="drop-shadow-sm shrink-0">
      <defs>
        <linearGradient id={gId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
          <stop offset="45%" stopColor={colorHex} stopOpacity="1" />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {symbol === 'circle' && (
        <>
          <circle cx="20" cy="20" r="15" fill={colorHex} />
          <circle cx="20" cy="20" r="15" fill={`url(#${gId})`} opacity="0.55" />
          <ellipse cx="14.5" cy="13" rx="4.5" ry="2.6" fill="#fff" opacity="0.42" transform="rotate(-25 14.5 13)" />
        </>
      )}
      {symbol === 'triangle' && (
        <>
          <polygon points="20,5 35,33 5,33" fill={colorHex} stroke={colorHex} strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="20,8 32,31 8,31" fill={`url(#${gId})`} opacity="0.42" />
          <line x1="17" y1="14" x2="12" y2="25" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.45" />
        </>
      )}
      {symbol === 'square' && (
        <>
          <rect x="6" y="6" width="28" height="28" rx="6" fill={colorHex} />
          <rect x="6" y="6" width="28" height="28" rx="6" fill={`url(#${gId})`} opacity="0.48" />
          <rect x="10" y="9.5" width="14" height="3.5" rx="2" fill="#fff" opacity="0.4" />
        </>
      )}
      {symbol === 'diamond' && (
        <>
          <polygon points="20,4 36,20 20,36 4,20" fill={colorHex} stroke={colorHex} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="20,7 33,20 20,33 7,20" fill={`url(#${gId})`} opacity="0.45" />
          <polygon points="20,7 27,15 20,16 13,15" fill="#fff" opacity="0.32" />
        </>
      )}
      {symbol !== 'circle' && symbol !== 'triangle' && symbol !== 'square' && symbol !== 'diamond' && (
        <>
          <polygon points="20,4 34,12 34,28 20,36 6,28 6,12" fill={colorHex} stroke={colorHex} strokeWidth="1.5" strokeLinejoin="round" />
          <polygon points="20,7 31,13.5 31,26.5 20,33 9,26.5 9,13.5" fill={`url(#${gId})`} opacity="0.42" />
          <line x1="13" y1="12" x2="21" y2="8" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.4" />
        </>
      )}
    </svg>
  );
};

const CubeFaceGlyph: React.FC<{
  symbol: 'dot' | 'cross' | 'stripe' | 'triangle' | 'ring' | 'star';
  colorHex: string;
  size?: number;
}> = ({ symbol, colorHex, size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 32 32">
    {symbol === 'dot' && <circle cx="16" cy="16" r="7.5" fill={colorHex} />}
    {symbol === 'ring' && (
      <circle cx="16" cy="16" r="8" fill="none" stroke={colorHex} strokeWidth="4" />
    )}
    {symbol === 'cross' && (
      <g stroke={colorHex} strokeWidth="4.2" strokeLinecap="round">
        <line x1="8" y1="8" x2="24" y2="24" />
        <line x1="24" y1="8" x2="8" y2="24" />
      </g>
    )}
    {symbol === 'stripe' && (
      <g stroke={colorHex} strokeWidth="3.2" strokeLinecap="round">
        <line x1="7" y1="10" x2="25" y2="10" />
        <line x1="7" y1="16" x2="25" y2="16" />
        <line x1="7" y1="22" x2="25" y2="22" />
      </g>
    )}
    {symbol === 'triangle' && <polygon points="16,6 27,25 5,25" fill={colorHex} />}
    {symbol === 'star' && (
      <polygon
        points="16,4 19.6,12 28,12.8 21.6,18.4 23.6,26.8 16,22.2 8.4,26.8 10.4,18.4 4,12.8 12.4,12"
        fill={colorHex}
      />
    )}
  </svg>
);

const MatchTileSvg: React.FC<{
  shape: 'circle' | 'square' | 'triangle' | 'diamond';
  colorHex: string;
  rotated?: boolean;
  size?: number;
}> = ({ shape, colorHex, rotated = false, size = 24 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 32 32"
    style={{ transform: rotated ? 'rotate(180deg)' : undefined }}
  >
    {shape === 'circle' && <circle cx="16" cy="16" r="10.5" fill={colorHex} />}
    {shape === 'square' && <rect x="6" y="6" width="20" height="20" rx="4.5" fill={colorHex} />}
    {shape === 'triangle' && (
      <polygon points="16,5 28,26 4,26" fill={colorHex} stroke={colorHex} strokeWidth="1.5" strokeLinejoin="round" />
    )}
    {shape === 'diamond' && <polygon points="16,4 28,16 16,28 4,16" fill={colorHex} />}
  </svg>
);

/* -------------------------------------------------------------------------- */
/* 1. Domino Pattern & Analogy Board                                          */
/* -------------------------------------------------------------------------- */

export const DominoSequenceBoard: React.FC<{
  question: QuestionItem;
  mode: 'sequence' | 'analogy';
  tiles: [number, number][];
  optionTiles: [number, number][];
  selectedIndex: number | null;
  disabled: boolean;
  onSelect: (idx: number) => void;
}> = ({ question, mode, tiles, optionTiles, selectedIndex, disabled, onSelect }) => {
  const revealedTile = disabled ? optionTiles[question.correctIndex] : null;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 p-3.5 rounded-2xl bg-gradient-to-br from-[#6D3DF5]/8 via-[var(--kq-surface-tint)] to-amber-500/8 border border-[var(--kq-border)]">
        {tiles.map((pair, idx) => (
          <React.Fragment key={idx}>
            <div className="transition-transform duration-300 hover:-translate-y-0.5">
              <DominoTileSvg top={pair[0]} bottom={pair[1]} size="md" />
            </div>
            {mode === 'analogy' && idx === 0 && (
              <span className="text-xl font-black text-[var(--kq-muted)] px-0.5">:</span>
            )}
            {mode === 'analogy' && idx === 1 && (
              <span className="text-lg font-black text-[#6D3DF5] px-1">→</span>
            )}
            {mode === 'analogy' && idx === 2 && (
              <span className="text-xl font-black text-[var(--kq-muted)] px-0.5">:</span>
            )}
          </React.Fragment>
        ))}
        {revealedTile ? (
          <div className="ring-2 ring-emerald-500 rounded-[11px] p-0.5 bg-emerald-500/10">
            <DominoTileSvg top={revealedTile[0]} bottom={revealedTile[1]} size="md" />
          </div>
        ) : (
          <DominoTileSvg top={0} bottom={0} size="md" mystery />
        )}
      </div>

      <div
        className={`grid gap-2.5 ${
          optionTiles.length === 3
            ? 'grid-cols-3'
            : optionTiles.length === 5
              ? 'grid-cols-3 sm:grid-cols-5'
              : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
        {optionTiles.map((tile, idx) => {
          const selected = selectedIndex === idx;
          const isCorrect = disabled && idx === question.correctIndex;
          const isWrong = disabled && selected && idx !== question.correctIndex;
          return (
            <button
              key={idx}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(idx)}
              className={`min-h-[104px] p-2.5 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1 relative cursor-pointer disabled:cursor-default ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-500/12 shadow-sm'
                  : isWrong
                    ? 'border-amber-500 bg-amber-500/12'
                    : selected
                      ? 'border-[#6D3DF5] bg-[#6D3DF5]/12 shadow-md -translate-y-0.5'
                      : 'border-[var(--kq-border)] bg-[var(--kq-surface)] hover:border-[#6D3DF5]/60'
              }`}
              aria-label={`Option ${String.fromCharCode(65 + idx)}: ${tile[0]} over ${tile[1]}`}
            >
              <span className="absolute top-1.5 left-2 text-[11px] font-bold text-[var(--kq-muted)]">
                {String.fromCharCode(65 + idx)}
              </span>
              <DominoTileSvg top={tile[0]} bottom={tile[1]} size="sm" />
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Number Matrix / Pyramid / Missing Operator Board                        */
/* -------------------------------------------------------------------------- */

export const NumberMatrixBoard: React.FC<{
  question: QuestionItem;
  mode: 'grid' | 'pyramid' | 'operator';
  cells: (number | string | null)[];
  cols: number;
  equationParts?: { a: number; b: number; result: number; missingOp: '+' | '-' | '×' | '÷' };
  selectedIndex: number | null;
  disabled: boolean;
  onSelect: (idx: number) => void;
}> = ({ question, mode, cells, cols, equationParts, selectedIndex, disabled, onSelect }) => {
  const revealedVal = disabled ? question.options[question.correctIndex] : '?';

  return (
    <div className="space-y-4">
      {mode === 'grid' && (
        <div
          className="grid gap-2 max-w-[260px] mx-auto p-3 rounded-2xl bg-gradient-to-br from-violet-500/10 via-[var(--kq-surface-tint)] to-teal-500/10 border border-[var(--kq-border)] shadow-inner"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {cells.map((val, idx) => {
            const isMissing = val === null;
            return (
              <div
                key={idx}
                className={`aspect-square rounded-xl border-2 flex items-center justify-center font-display text-xl font-extrabold tabular-nums transition-all ${
                  isMissing
                    ? disabled
                      ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[#6D3DF5]/12 border-[#6D3DF5] border-dashed text-[#6D3DF5] dark:text-violet-300 animate-pulse'
                    : 'bg-[var(--kq-surface)] border-[var(--kq-border)] text-[var(--kq-text)] shadow-sm'
                }`}
              >
                {isMissing ? revealedVal : val}
              </div>
            );
          })}
        </div>
      )}

      {mode === 'pyramid' && (
        <div className="flex flex-col items-center gap-2 p-3.5 rounded-2xl bg-gradient-to-b from-violet-500/8 to-[var(--kq-surface-tint)] border border-[var(--kq-border)]">
          {[cells.slice(0, 1), cells.slice(1, 3), cells.slice(3, 6)].map((row, rIdx) => (
            <div key={rIdx} className="flex items-center justify-center gap-2">
              {row.map((val, cIdx) => {
                const isMissing = val === null;
                return (
                  <div
                    key={cIdx}
                    className={`w-16 h-12 rounded-xl border-2 flex items-center justify-center font-display text-lg font-extrabold tabular-nums shadow-sm ${
                      isMissing
                        ? disabled
                          ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                          : 'bg-[#6D3DF5]/14 border-[#6D3DF5] border-dashed text-[#6D3DF5] dark:text-violet-300 animate-pulse'
                        : 'bg-[var(--kq-surface)] border-[var(--kq-border)] text-[var(--kq-text)]'
                    }`}
                  >
                    {isMissing ? revealedVal : val}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}

      {mode === 'operator' && equationParts && (
        <div className="flex items-center justify-center gap-2.5 sm:gap-3 py-5 px-3 rounded-2xl bg-gradient-to-r from-violet-500/10 via-[var(--kq-surface-tint)] to-amber-500/10 border border-[var(--kq-border)]">
          <div className="min-w-[54px] h-14 px-3 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] shadow-sm flex items-center justify-center font-display text-2xl font-extrabold tabular-nums text-[var(--kq-text)]">
            {equationParts.a}
          </div>
          <div
            className={`w-12 h-12 rounded-xl border-2 flex items-center justify-center text-2xl font-black ${
              disabled
                ? 'bg-emerald-500/15 border-emerald-500 text-emerald-700 dark:text-emerald-300'
                : 'bg-[#6D3DF5]/14 border-[#6D3DF5] border-dashed text-[#6D3DF5] dark:text-violet-300 animate-pulse'
            }`}
          >
            {disabled ? equationParts.missingOp : '?'}
          </div>
          <div className="min-w-[54px] h-14 px-3 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] shadow-sm flex items-center justify-center font-display text-2xl font-extrabold tabular-nums text-[var(--kq-text)]">
            {equationParts.b}
          </div>
          <span className="text-2xl font-black text-[var(--kq-muted)]">=</span>
          <div className="min-w-[60px] h-14 px-3 rounded-2xl bg-[#6D3DF5]/10 border border-[#6D3DF5]/35 flex items-center justify-center font-display text-2xl font-extrabold tabular-nums text-[#6D3DF5] dark:text-violet-300">
            {equationParts.result}
          </div>
        </div>
      )}

      <div
        className={`grid gap-2.5 ${
          question.options.length === 3
            ? 'grid-cols-3'
            : question.options.length === 5
              ? 'grid-cols-3 sm:grid-cols-5'
              : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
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
              className={`min-h-[54px] rounded-2xl border-2 font-display text-xl font-extrabold tabular-nums transition-all cursor-pointer disabled:cursor-default ${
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
/* 3. Visual Symbol Algebra Board                                             */
/* -------------------------------------------------------------------------- */

export const SymbolAlgebraBoard: React.FC<{
  question: QuestionItem;
  equations: {
    tokens: { kind: 'symbol' | 'number' | 'op'; value: string; colorHex?: string }[];
    result: number | '?';
  }[];
  selectedIndex: number | null;
  disabled: boolean;
  onSelect: (idx: number) => void;
}> = ({ question, equations, selectedIndex, disabled, onSelect }) => {
  const revealedVal = disabled ? question.options[question.correctIndex] : '?';
  return (
    <div className="space-y-4">
      <div className="space-y-2.5 p-3.5 rounded-2xl bg-gradient-to-br from-[#6D3DF5]/6 via-[var(--kq-surface-tint)] to-rose-500/6 border border-[var(--kq-border)] max-w-md mx-auto">
        {equations.map((eq, rIdx) => {
          const isFinal = eq.result === '?';
          return (
            <div
              key={rIdx}
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border ${
                isFinal
                  ? 'bg-[#6D3DF5]/10 border-[#6D3DF5]/40'
                  : 'bg-[var(--kq-surface)] border-[var(--kq-border)]'
              }`}
            >
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                {eq.tokens.map((tok, tIdx) =>
                  tok.kind === 'symbol' ? (
                    <AlgebraShapeSvg
                      key={tIdx}
                      symbol={tok.value}
                      colorHex={tok.colorHex ?? '#6D3DF5'}
                      size={32}
                    />
                  ) : (
                    <span
                      key={tIdx}
                      className="text-lg font-black text-[var(--kq-muted)] px-0.5 tabular-nums"
                    >
                      {tok.value}
                    </span>
                  )
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-lg font-black text-[var(--kq-muted)]">=</span>
                <span
                  className={`min-w-[42px] h-9 px-2 rounded-lg flex items-center justify-center font-display text-lg font-extrabold tabular-nums ${
                    isFinal
                      ? disabled
                        ? 'bg-emerald-500/18 text-emerald-700 dark:text-emerald-300 border border-emerald-500'
                        : 'bg-[#6D3DF5] text-white animate-pulse'
                      : 'bg-[var(--kq-surface-tint)] text-[var(--kq-text)]'
                  }`}
                >
                  {isFinal ? revealedVal : eq.result}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div
        className={`grid gap-2.5 ${
          question.options.length === 3
            ? 'grid-cols-3'
            : question.options.length === 5
              ? 'grid-cols-3 sm:grid-cols-5'
              : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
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
              className={`min-h-[54px] rounded-2xl border-2 font-display text-xl font-extrabold tabular-nums transition-all cursor-pointer disabled:cursor-default ${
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
/* 4. Human Benchmark "Chimp Test" Board                                      */
/* -------------------------------------------------------------------------- */

export const ChimpTestBoard: React.FC<{
  questionId: string;
  gridCols: number;
  gridRows: number;
  positions: number[];
  hideMode: 'after_first' | 'after_flash';
  flashMillis: number;
  tappedOrder: number[];
  disabled: boolean;
  onChange: (next: number[]) => void;
}> = ({
  questionId,
  gridCols,
  gridRows,
  positions,
  hideMode,
  flashMillis,
  tappedOrder,
  disabled,
  onChange,
}) => {
  const [flashHidden, setFlashHidden] = useState(false);
  const [flashPct, setFlashPct] = useState(100);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setFlashHidden(false);
    setFlashPct(100);
    if (hideMode !== 'after_flash') return;

    const start = Date.now();
    timerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.max(0, 100 - (elapsed / flashMillis) * 100);
      setFlashPct(pct);
      if (elapsed >= flashMillis) {
        setFlashHidden(true);
        if (timerRef.current) window.clearInterval(timerRef.current);
      }
    }, 60);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [questionId, hideMode, flashMillis]);

  const numbersHidden =
    !disabled && (hideMode === 'after_flash' ? flashHidden : tappedOrder.length > 0);
  const posToNumber = new Map<number, number>();
  positions.forEach((cellIdx, i) => posToNumber.set(cellIdx, i + 1));

  const totalCells = gridCols * gridRows;

  return (
    <div className="space-y-3 flex flex-col items-center">
      <div className="w-full max-w-[300px] space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--kq-muted)] tabular-nums">
          <span>
            {tappedOrder.length === 0
              ? hideMode === 'after_flash' && !flashHidden
                ? 'Memorize positions...'
                : 'Tap 1 first'
              : `Tapped ${tappedOrder.length} / ${positions.length}`}
          </span>
          {!disabled && tappedOrder.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="px-2 py-0.5 rounded-lg bg-[var(--kq-surface-tint)] text-[#6D3DF5] dark:text-violet-300 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          )}
        </div>
        {hideMode === 'after_flash' && !flashHidden && !disabled && (
          <div className="h-1.5 rounded-full bg-[var(--kq-surface-tint)] overflow-hidden">
            <div
              className="h-full rounded-full bg-teal-500 transition-[width] duration-75"
              style={{ width: `${flashPct}%` }}
            />
          </div>
        )}
      </div>

      <div
        className="grid gap-2 p-2.5 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] max-w-[320px] w-full"
        style={{ gridTemplateColumns: `repeat(${gridCols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: totalCells }, (_, cellIdx) => {
          const num = posToNumber.get(cellIdx);
          const tapIdx = tappedOrder.indexOf(cellIdx);
          const isTapped = tapIdx !== -1;
          const isTargetCell = num !== undefined;
          const isCorrectHit = disabled && isTapped && positions[tapIdx] === cellIdx;
          const isWrongHit = disabled && isTapped && positions[tapIdx] !== cellIdx;

          if (!isTargetCell && !isTapped) {
            return <div key={cellIdx} className="aspect-square rounded-xl" />;
          }

          return (
            <button
              key={cellIdx}
              type="button"
              disabled={disabled || isTapped || (hideMode === 'after_flash' && !flashHidden)}
              onClick={() => {
                if (tappedOrder.length >= positions.length) return;
                onChange([...tappedOrder, cellIdx]);
              }}
              className={`aspect-square rounded-xl border-2 font-display text-lg font-extrabold flex items-center justify-center transition-all cursor-pointer disabled:cursor-default ${
                isCorrectHit
                  ? 'bg-emerald-500 border-emerald-300 text-white'
                  : isWrongHit
                    ? 'bg-rose-500/20 border-rose-500 text-rose-600 dark:text-rose-300'
                    : isTapped
                      ? 'bg-teal-500/18 border-teal-500 text-teal-700 dark:text-teal-300 scale-95'
                      : numbersHidden
                        ? 'bg-gradient-to-br from-[#6D3DF5] to-teal-500 border-white/40 shadow-md text-transparent'
                        : 'bg-[var(--kq-surface)] border-[#6D3DF5]/60 text-[var(--kq-text)] shadow-sm hover:scale-105'
              }`}
              aria-label={isTapped ? `Selected step ${tapIdx + 1}` : numbersHidden ? 'Hidden tile' : `Number ${num}`}
            >
              {disabled
                ? num ?? <X className="w-4 h-4" />
                : isTapped
                  ? <Check className="w-4 h-4" />
                  : numbersHidden
                    ? ''
                    : num}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Digit Span Forward / Reverse Board                                      */
/* -------------------------------------------------------------------------- */

export const DigitSpanBoard: React.FC<{
  questionId: string;
  digits: number[];
  reverse: boolean;
  stepMillis: number;
  value: string;
  disabled: boolean;
  onChange: (next: string) => void;
}> = ({ questionId, digits, reverse, stepMillis, value, disabled, onChange }) => {
  const [phase, setPhase] = useState<'showing' | 'input'>('showing');
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [peeksLeft, setPeeksLeft] = useState(1);
  const [playNonce, setPlayNonce] = useState(0);

  useEffect(() => {
    setPhase('showing');
    setActiveIdx(0);
    setPeeksLeft(1);
  }, [questionId]);

  useEffect(() => {
    if (disabled) {
      setPhase('input');
      return;
    }
    setPhase('showing');
    setActiveIdx(0);
    let idx = 0;
    const id = window.setInterval(() => {
      idx += 1;
      if (idx >= digits.length) {
        window.clearInterval(id);
        setPhase('input');
      } else {
        setActiveIdx(idx);
      }
    }, stepMillis);
    return () => window.clearInterval(id);
  }, [questionId, playNonce, digits.length, stepMillis, disabled]);

  const expected = reverse ? [...digits].reverse().join('') : digits.join('');

  return (
    <div className="space-y-4 max-w-[300px] mx-auto">
      <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--kq-muted)]">
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--kq-surface-tint)] text-[#6D3DF5] dark:text-violet-300">
          {reverse ? (
            <>
              <ArrowLeft className="w-3.5 h-3.5" /> Reverse order
            </>
          ) : (
            <>
              <ArrowRight className="w-3.5 h-3.5" /> Same order
            </>
          )}
        </span>
        {phase === 'input' && !disabled && (
          <button
            type="button"
            disabled={peeksLeft <= 0}
            onClick={() => {
              if (peeksLeft <= 0) return;
              setPeeksLeft((p) => p - 1);
              setPlayNonce((n) => n + 1);
            }}
            className="px-2.5 py-1 rounded-lg bg-[var(--kq-surface-tint)] text-[#2563EB] dark:text-sky-300 disabled:opacity-45 flex items-center gap-1 cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5" /> Replay ({peeksLeft})
          </button>
        )}
      </div>

      {/* Focal lens / input slots */}
      <div className="h-24 rounded-2xl bg-gradient-to-br from-[#2563EB]/12 via-[var(--kq-surface-tint)] to-[#6D3DF5]/12 border border-[var(--kq-border)] flex flex-col items-center justify-center gap-2 relative overflow-hidden">
        {phase === 'showing' ? (
          <>
            <span
              key={`${playNonce}_${activeIdx}`}
              className="font-display text-5xl font-black text-[#2563EB] dark:text-sky-300 tabular-nums animate-pulse"
            >
              {digits[activeIdx]}
            </span>
            <div className="flex items-center gap-1.5">
              {digits.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${
                    i === activeIdx ? 'w-5 bg-[#2563EB]' : i < activeIdx ? 'w-2 bg-[#2563EB]/45' : 'w-2 bg-[var(--kq-border)]'
                  }`}
                />
              ))}
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center gap-2 px-3">
            {digits.map((_, i) => {
              const ch = value[i];
              const isCorrectPos = disabled && ch === expected[i];
              const isWrongPos = disabled && ch !== expected[i];
              return (
                <div
                  key={i}
                  className={`w-10 h-12 rounded-xl border-2 flex items-center justify-center font-display text-2xl font-extrabold tabular-nums ${
                    isCorrectPos
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : isWrongPos
                        ? 'border-rose-500 bg-rose-500/12 text-rose-600 dark:text-rose-300'
                        : ch !== undefined
                          ? 'border-[#2563EB] bg-[var(--kq-surface)] text-[var(--kq-text)]'
                          : 'border-dashed border-[var(--kq-border)] bg-[var(--kq-surface)]/50 text-[var(--kq-muted)]'
                  }`}
                >
                  {disabled ? expected[i] : ch ?? '·'}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tactile 0–9 Keypad */}
      {phase === 'input' && !disabled && (
        <div className="grid grid-cols-3 gap-2">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                if (value.length >= digits.length) return;
                onChange(value + String(d));
              }}
              className="h-12 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] hover:border-[#2563EB] font-display text-xl font-bold text-[var(--kq-text)] shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onChange('')}
            className="h-12 rounded-xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-muted)] cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => {
              if (value.length >= digits.length) return;
              onChange(value + '0');
            }}
            className="h-12 rounded-xl bg-[var(--kq-surface)] border border-[var(--kq-border)] hover:border-[#2563EB] font-display text-xl font-bold text-[var(--kq-text)] shadow-sm active:scale-95 transition-all cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => onChange(value.slice(0, -1))}
            aria-label="Backspace"
            className="h-12 rounded-xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] flex items-center justify-center text-[var(--kq-muted)] cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. Feature Match / Spot the Changed Tile Board                             */
/* -------------------------------------------------------------------------- */

export const FeatureMatchBoard: React.FC<{
  mode: 'spot' | 'same_diff';
  gridSize: number;
  leftCells: { shape: 'circle' | 'square' | 'triangle' | 'diamond'; colorHex: string; rotated?: boolean }[];
  rightCells: { shape: 'circle' | 'square' | 'triangle' | 'diamond'; colorHex: string; rotated?: boolean }[];
  changedIndex: number | null;
  selectedTileIndex: number | null;
  selectedMcqIndex: number | null;
  disabled: boolean;
  onSelectTile: (idx: number) => void;
  onSelectMcq: (idx: number) => void;
}> = ({
  mode,
  gridSize,
  leftCells,
  rightCells,
  changedIndex,
  selectedTileIndex,
  selectedMcqIndex,
  disabled,
  onSelectTile,
  onSelectMcq,
}) => {
  const tileSize = gridSize >= 4 ? 20 : 26;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 max-w-[380px] mx-auto">
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-center text-[var(--kq-muted)]">
            Original
          </div>
          <div
            className="grid gap-1.5 p-2 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)]"
            style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
          >
            {leftCells.map((c, idx) => (
              <div
                key={idx}
                className="aspect-square rounded-lg bg-[var(--kq-surface)] border border-[var(--kq-border)] flex items-center justify-center"
              >
                <MatchTileSvg shape={c.shape} colorHex={c.colorHex} rotated={c.rotated} size={tileSize} />
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-wider text-center text-[#059669] dark:text-emerald-300">
            {mode === 'spot' ? 'Tap changed tile' : 'Compare'}
          </div>
          <div
            className="grid gap-1.5 p-2 rounded-2xl bg-[var(--kq-surface-tint)] border border-[#059669]/35"
            style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
          >
            {rightCells.map((c, idx) => {
              const isSelected = selectedTileIndex === idx;
              const isTarget = changedIndex === idx;
              const isHit = disabled && mode === 'spot' && isTarget;
              const isWrong = disabled && mode === 'spot' && isSelected && !isTarget;
              return mode === 'spot' ? (
                <button
                  key={idx}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectTile(idx)}
                  aria-label={`Right grid tile ${idx + 1}`}
                  className={`aspect-square rounded-lg border-2 flex items-center justify-center transition-all cursor-pointer disabled:cursor-default ${
                    isHit
                      ? 'border-emerald-500 bg-emerald-500/18 scale-105'
                      : isWrong
                        ? 'border-rose-500 bg-rose-500/15'
                        : isSelected
                          ? 'border-[#6D3DF5] bg-[#6D3DF5]/14 scale-105'
                          : 'border-[var(--kq-border)] bg-[var(--kq-surface)] hover:border-[#059669]'
                  }`}
                >
                  <MatchTileSvg shape={c.shape} colorHex={c.colorHex} rotated={c.rotated} size={tileSize} />
                </button>
              ) : (
                <div
                  key={idx}
                  className={`aspect-square rounded-lg border flex items-center justify-center ${
                    disabled && isTarget
                      ? 'border-rose-500 bg-rose-500/14'
                      : 'border-[var(--kq-border)] bg-[var(--kq-surface)]'
                  }`}
                >
                  <MatchTileSvg shape={c.shape} colorHex={c.colorHex} rotated={c.rotated} size={tileSize} />
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {mode === 'same_diff' && (
        <div className="grid grid-cols-2 gap-3 max-w-[300px] mx-auto">
          {['Same (=)', 'Different (≠)'].map((label, idx) => {
            const correctIdx = changedIndex === null ? 0 : 1;
            const selected = selectedMcqIndex === idx;
            const isCorrect = disabled && idx === correctIdx;
            const isWrong = disabled && selected && idx !== correctIdx;
            return (
              <button
                key={label}
                type="button"
                disabled={disabled}
                onClick={() => onSelectMcq(idx)}
                className={`min-h-[52px] rounded-2xl border-2 font-bold text-sm transition-all cursor-pointer disabled:cursor-default ${
                  isCorrect
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : isWrong
                      ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      : selected
                        ? 'border-[#6D3DF5] bg-[#6D3DF5] text-white'
                        : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:border-[#6D3DF5]/60'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. Cube Net Folding Board (2D Cross Net → Isometric 3D Cubes)              */
/* -------------------------------------------------------------------------- */

const IsometricCubeSvg: React.FC<{
  faces: { symbol: 'dot' | 'cross' | 'stripe' | 'triangle' | 'ring' | 'star'; colorHex: string }[];
  triple: [number, number, number];
  size?: number;
}> = ({ faces, triple, size = 76 }) => {
  const [topIdx, frontIdx, rightIdx] = triple;
  const fTop = faces[topIdx];
  const fFront = faces[frontIdx];
  const fRight = faces[rightIdx];

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" className="drop-shadow-md">
      {/* Top face */}
      <polygon
        points="50,10 88,31 50,52 12,31"
        fill="#FFFFFF"
        stroke="#475569"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Front-left face */}
      <polygon
        points="12,31 50,52 50,90 12,69"
        fill="#E2E8F0"
        stroke="#475569"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {/* Right face (deepest shade) */}
      <polygon
        points="88,31 50,52 50,90 88,69"
        fill="#CBD5E1"
        stroke="#475569"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Glyphs centered inside each isometric face */}
      <g transform="translate(36, 17)">
        <CubeFaceGlyph symbol={fTop.symbol} colorHex={fTop.colorHex} size={28} />
      </g>
      <g transform="translate(17, 46)">
        <CubeFaceGlyph symbol={fFront.symbol} colorHex={fFront.colorHex} size={28} />
      </g>
      <g transform="translate(55, 46)">
        <CubeFaceGlyph symbol={fRight.symbol} colorHex={fRight.colorHex} size={28} />
      </g>
    </svg>
  );
};

export const CubeNetBoard: React.FC<{
  question: QuestionItem;
  faces: { symbol: 'dot' | 'cross' | 'stripe' | 'triangle' | 'ring' | 'star'; colorHex: string }[];
  cubeOptions: [number, number, number][];
  selectedIndex: number | null;
  disabled: boolean;
  onSelect: (idx: number) => void;
}> = ({ question, faces, cubeOptions, selectedIndex, disabled, onSelect }) => {
  // Cross net layout: (row, col) -> faceIdx
  const netCells: { r: number; c: number; idx: number }[] = [
    { r: 0, c: 1, idx: 0 }, // Top
    { r: 1, c: 0, idx: 4 }, // Left
    { r: 1, c: 1, idx: 1 }, // Front
    { r: 1, c: 2, idx: 2 }, // Right
    { r: 1, c: 3, idx: 3 }, // Back
    { r: 2, c: 1, idx: 5 }, // Bottom
  ];
  const cellMap = new Map(netCells.map((n) => [`${n.r}_${n.c}`, n.idx]));

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center p-3.5 rounded-2xl bg-gradient-to-br from-[#5B3CF5]/8 via-[var(--kq-surface-tint)] to-teal-500/8 border border-[var(--kq-border)]">
        <div className="grid grid-cols-4 gap-1">
          {[0, 1, 2].map((r) =>
            [0, 1, 2, 3].map((c) => {
              const fIdx = cellMap.get(`${r}_${c}`);
              if (fIdx === undefined) {
                return <div key={`${r}_${c}`} className="w-12 h-12" />;
              }
              const face = faces[fIdx];
              return (
                <div
                  key={`${r}_${c}`}
                  className="w-12 h-12 rounded-lg bg-white border-2 border-dashed border-slate-400 shadow-sm flex items-center justify-center"
                >
                  <CubeFaceGlyph symbol={face.symbol} colorHex={face.colorHex} size={30} />
                </div>
              );
            })
          )}
        </div>
      </div>

      <div
        className={`grid gap-2.5 ${
          cubeOptions.length === 3
            ? 'grid-cols-3'
            : cubeOptions.length === 5
              ? 'grid-cols-2 sm:grid-cols-5'
              : 'grid-cols-2 sm:grid-cols-4'
        }`}
      >
        {cubeOptions.map((triple, idx) => {
          const selected = selectedIndex === idx;
          const isCorrect = disabled && idx === question.correctIndex;
          const isWrong = disabled && selected && idx !== question.correctIndex;
          return (
            <button
              key={idx}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(idx)}
              aria-label={`Cube ${String.fromCharCode(65 + idx)}`}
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
              <IsometricCubeSvg faces={faces} triple={triple} size={74} />
            </button>
          );
        })}
      </div>
    </div>
  );
};
