import React from 'react';
import { Check, Compass, Flag, RotateCcw, Shuffle, Sparkles, X, Zap } from 'lucide-react';
import { RoverCommand, RoverDirection } from '../types/knowiq';

/* -------------------------------------------------------------------------- */
/* 1. Interactive Balance Scale Board                                         */
/* -------------------------------------------------------------------------- */
export const BalanceScaleBoard: React.FC<{
  leftExpression: string;
  leftTargetWeight: number;
  rightBaseWeight: number;
  weightChips: number[];
  maxChips: number;
  selectedChipIndices: number[];
  disabled: boolean;
  onChange: (nextIndices: number[]) => void;
}> = ({
  leftExpression,
  leftTargetWeight,
  rightBaseWeight,
  weightChips,
  maxChips,
  selectedChipIndices,
  disabled,
  onChange,
}) => {
  const addedSum = selectedChipIndices.reduce((acc, idx) => acc + (weightChips[idx] ?? 0), 0);
  const rightTotal = rightBaseWeight + addedSum;
  const isBalanced = rightTotal === leftTargetWeight;

  // Before checking: beam responds smoothly to loaded chip weight (no trial-and-error spoiler!).
  // After checking: settles into true left-vs-right physics tilt!
  const beamAngle = disabled
    ? Math.max(-14, Math.min(14, (rightTotal - leftTargetWeight) * 1.4))
    : Math.max(-10, Math.min(10, -8 + selectedChipIndices.length * 3.5));

  const toggleChip = (idx: number) => {
    if (disabled) return;
    if (selectedChipIndices.includes(idx)) {
      onChange(selectedChipIndices.filter((i) => i !== idx));
    } else if (selectedChipIndices.length < maxChips) {
      onChange([...selectedChipIndices, idx]);
    }
  };

  return (
    <div className="space-y-4">
      {/* Animated Sculpted Balance Scale */}
      <div
        className={`rounded-2xl border p-3.5 sm:p-4 max-w-md mx-auto transition-all duration-300 ${
          disabled && isBalanced
            ? 'bg-emerald-500/[0.06] border-emerald-500/40 shadow-[0_10px_28px_-10px_rgba(13,148,136,0.3)]'
            : 'bg-[var(--kq-bg)]/80 border-[var(--kq-border)]/80 shadow-[inset_0_1px_2px_rgba(20,21,26,0.04)]'
        }`}
      >
        <svg viewBox="0 0 320 156" className="w-full h-auto max-h-[168px] mx-auto overflow-visible">
          {/* Base Pedestal */}
          <rect
            x="116"
            y="138"
            width="88"
            height="10"
            rx="5"
            fill={disabled && isBalanced ? '#0D9488' : '#5B3CF5'}
            opacity="0.22"
          />
          <path
            d="M160 44 L144 138 L176 138 Z"
            fill={disabled && isBalanced ? '#0D9488' : '#5B3CF5'}
            opacity="0.18"
          />
          <circle
            cx="160"
            cy="44"
            r="7.5"
            fill={disabled && isBalanced ? '#0D9488' : '#5B3CF5'}
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="1.5"
          />

          {/* Tilting Beam Group */}
          <g
            style={{
              transform: `rotate(${beamAngle}deg)`,
              transformOrigin: '160px 44px',
              transition: 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1)',
            }}
          >
            <line
              x1="46"
              y1="44"
              x2="274"
              y2="44"
              stroke={disabled && isBalanced ? '#0D9488' : '#5B3CF5'}
              strokeWidth="6"
              strokeLinecap="round"
            />
            <line
              x1="54"
              y1="42.5"
              x2="266"
              y2="42.5"
              stroke="rgba(255,255,255,0.4)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <circle
              cx="46"
              cy="44"
              r="5"
              fill={disabled && isBalanced ? '#2DD4BF' : '#7F63FF'}
              stroke="rgba(255,255,255,0.75)"
              strokeWidth="1.4"
            />
            <circle
              cx="274"
              cy="44"
              r="5"
              fill={disabled && isBalanced ? '#2DD4BF' : '#7F63FF'}
              stroke="rgba(255,255,255,0.75)"
              strokeWidth="1.4"
            />

            {/* Left Pan Hangers & Ceramic Plate */}
            <line
              x1="46"
              y1="44"
              x2="28"
              y2="96"
              stroke={disabled && isBalanced ? '#0D9488' : '#5B3CF5'}
              strokeWidth="1.8"
              opacity="0.5"
            />
            <line
              x1="46"
              y1="44"
              x2="64"
              y2="96"
              stroke={disabled && isBalanced ? '#0D9488' : '#5B3CF5'}
              strokeWidth="1.8"
              opacity="0.5"
            />
            <rect
              x="12"
              y="96"
              width="68"
              height="30"
              rx="10"
              fill="var(--kq-surface)"
              stroke={disabled && isBalanced ? '#0D9488' : '#5B3CF5'}
              strokeWidth="1.8"
            />
            <text
              x="46"
              y="115.5"
              textAnchor="middle"
              fill={disabled && isBalanced ? '#0D9488' : '#5B3CF5'}
              fontSize="11.5"
              fontWeight="800"
            >
              {leftExpression}
            </text>

            {/* Right Pan Hangers & Ceramic Plate */}
            <line
              x1="274"
              y1="44"
              x2="256"
              y2="96"
              stroke={disabled && isBalanced ? '#0D9488' : '#5B3CF5'}
              strokeWidth="1.8"
              opacity="0.5"
            />
            <line
              x1="274"
              y1="44"
              x2="292"
              y2="96"
              stroke={disabled && isBalanced ? '#0D9488' : '#5B3CF5'}
              strokeWidth="1.8"
              opacity="0.5"
            />
            <rect
              x="240"
              y="96"
              width="68"
              height="30"
              rx="10"
              fill={disabled ? (isBalanced ? '#0D9488' : '#D97706') : '#5B3CF5'}
              stroke="rgba(255,255,255,0.4)"
              strokeWidth="1"
            />
            <text
              x="274"
              y="115.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12"
              fontWeight="800"
            >
              {rightTotal}
            </text>
          </g>
        </svg>

        {disabled && isBalanced && (
          <div className="kq-aha-pop flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 pt-1">
            <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.8} />
            <span>Balanced · {leftTargetWeight} = {rightTotal}</span>
          </div>
        )}

        {/* Right Pan Breakdown Pill */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
          <span className="text-[var(--kq-muted)] tabular-nums">
            Right pan: {rightBaseWeight} base
            {selectedChipIndices.length > 0 && (
              <span className="text-[#6D3DF5] dark:text-violet-300">
                {' '}
                + {selectedChipIndices.map((i) => weightChips[i]).join(' + ')} = {rightTotal}
              </span>
            )}
          </span>
          {!disabled && selectedChipIndices.length > 0 && (
            <button
              onClick={() => onChange([])}
              className="text-[11px] font-bold text-[var(--kq-muted)] hover:text-[#6D3DF5] flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Clear
            </button>
          )}
        </div>
      </div>

      {/* Tactile Weight Chips */}
      <div className="space-y-2">
        <p className="text-xs font-bold text-[var(--kq-muted)] text-center tabular-nums">
          Tap weight chips to load onto right pan ({selectedChipIndices.length}/{maxChips} used)
        </p>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 max-w-md mx-auto">
          {weightChips.map((val, idx) => {
            const selected = selectedChipIndices.includes(idx);
            const atLimit = !selected && selectedChipIndices.length >= maxChips;
            return (
              <button
                key={`${val}_${idx}`}
                disabled={disabled || atLimit}
                onClick={() => toggleChip(idx)}
                className={`min-h-[48px] rounded-2xl border-2 font-display font-bold text-base tabular-nums transition-all ${
                  selected
                    ? 'bg-[#6D3DF5] border-violet-400 text-white shadow-sm -translate-y-0.5'
                    : 'bg-[var(--kq-surface)] border-[var(--kq-border)] text-[var(--kq-text)] hover:border-[#6D3DF5]/60 disabled:opacity-40'
                }`}
              >
                +{val}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Interactive 3×3 Logic Deduction Grid                                    */
/* -------------------------------------------------------------------------- */
export const LogicDeductionBoard: React.FC<{
  rowLabels: string[];
  colLabels: string[];
  clues: string[];
  solutionRowToCol: number[];
  marks: Record<string, 'yes' | 'no'>;
  disabled: boolean;
  onChange: (nextMarks: Record<string, 'yes' | 'no'>) => void;
}> = ({ rowLabels, colLabels, clues, solutionRowToCol, marks, disabled, onChange }) => {
  const cycleCell = (r: number, c: number) => {
    if (disabled) return;
    const key = `${r}_${c}`;
    const cur = marks[key];
    const next = { ...marks };
    if (!cur) {
      next[key] = 'yes';
    } else if (cur === 'yes') {
      next[key] = 'no';
    } else {
      delete next[key];
    }
    onChange(next);
  };

  const yesCount = Object.values(marks).filter((v) => v === 'yes').length;

  return (
    <div className="space-y-4">
      {/* Clues Strip */}
      <div className="rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] p-3.5 space-y-1.5">
        <p className="text-[11px] font-bold text-[#6D3DF5] dark:text-violet-300">
          Clues (Tap cell: ✓ Match · ✕ Rule Out)
        </p>
        <ul className="space-y-1 text-xs sm:text-sm font-semibold text-[var(--kq-text)]">
          {clues.map((clue, idx) => (
            <li key={idx} className="flex items-start gap-2">
              <span className="text-[#6D3DF5] dark:text-violet-300 font-bold tabular-nums">
                {idx + 1}.
              </span>
              <span>{clue}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* 3x3 Interactive Matrix */}
      <div className="max-w-sm mx-auto space-y-2">
        <div className="grid grid-cols-4 gap-2 items-center">
          <div />
          {colLabels.map((col) => (
            <div
              key={col}
              className="text-center text-xs font-bold text-[var(--kq-muted)] truncate px-1"
            >
              {col}
            </div>
          ))}

          {rowLabels.map((row, r) => (
            <React.Fragment key={row}>
              <div className="text-xs sm:text-sm font-bold text-[var(--kq-text)] truncate pr-1">
                {row}
              </div>
              {colLabels.map((col, c) => {
                const key = `${r}_${c}`;
                const mark = marks[key];
                const isTrueSolution = solutionRowToCol[r] === c;
                const showCorrectHighlight = disabled && isTrueSolution;
                const showWrongYes = disabled && mark === 'yes' && !isTrueSolution;

                return (
                  <button
                    key={key}
                    disabled={disabled}
                    onClick={() => cycleCell(r, c)}
                    aria-label={`${row} with ${col}: ${mark ?? 'blank'}`}
                    className={`min-h-[50px] rounded-xl border-2 flex items-center justify-center font-bold transition-all ${
                      showCorrectHighlight
                        ? 'border-emerald-500 bg-emerald-500/18 text-emerald-600 dark:text-emerald-400'
                        : showWrongYes
                          ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                          : mark === 'yes'
                            ? 'border-[#6D3DF5] bg-[#6D3DF5] text-white shadow-sm'
                            : mark === 'no'
                              ? 'border-[var(--kq-border)] bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
                              : 'border-[var(--kq-border)] bg-[var(--kq-surface)] hover:border-[#6D3DF5]/60 text-[var(--kq-muted)]'
                    }`}
                  >
                    {showCorrectHighlight ? (
                      <Check className="w-5 h-5" />
                    ) : mark === 'yes' ? (
                      <Check className="w-5 h-5" />
                    ) : mark === 'no' ? (
                      <X className="w-4 h-4 opacity-70" />
                    ) : (
                      <span className="text-[11px] opacity-35">·</span>
                    )}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </div>

        <div className="flex items-center justify-between text-xs font-bold text-[var(--kq-muted)] px-1">
          <span className="tabular-nums">Placed ✓: {yesCount} / {rowLabels.length}</span>
          {!disabled && Object.keys(marks).length > 0 && (
            <button
              onClick={() => onChange({})}
              className="hover:text-[#6D3DF5] flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Reset Grid
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Interactive Spatial Rover Path Trace Board                              */
/* -------------------------------------------------------------------------- */
const DIR_ROTATION: Record<RoverDirection, number> = {
  N: 0,
  E: 90,
  S: 180,
  W: 270,
};

export const RoverPathBoard: React.FC<{
  gridSize: number;
  startIndex: number;
  startDir: RoverDirection;
  commands: RoverCommand[];
  targetIndex: number;
  pathIndices: number[];
  blockedIndices: number[];
  selectedTarget: number | null;
  disabled: boolean;
  onChange: (nextTarget: number) => void;
}> = ({
  gridSize,
  startIndex,
  startDir,
  commands,
  targetIndex,
  pathIndices,
  blockedIndices,
  selectedTarget,
  disabled,
  onChange,
}) => {
  const totalCells = gridSize * gridSize;

  return (
    <div className="space-y-4">
      {/* Command Sequence Strip */}
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {commands.map((cmd, idx) => (
          <span
            key={idx}
            className="px-2.5 py-1.5 rounded-xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-text)] flex items-center gap-1"
          >
            <span className="text-[#6D3DF5] dark:text-violet-300 tabular-nums">{idx + 1}.</span>
            <span>{cmd.label}</span>
          </span>
        ))}
      </div>

      {/* Coordinate Board */}
      <div className="flex flex-col items-center gap-2">
        <div
          className="grid gap-1.5 p-2.5 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)]"
          style={{
            gridTemplateColumns: `repeat(${gridSize}, minmax(48px, 58px))`,
          }}
        >
          {Array.from({ length: totalCells }, (_, idx) => {
            const isStart = idx === startIndex;
            const isBlocked = blockedIndices.includes(idx);
            const isSelected = selectedTarget === idx;
            const isTarget = idx === targetIndex;
            const stepPos = disabled ? pathIndices.indexOf(idx) : -1;
            const onPath = disabled && stepPos > 0 && !isTarget;

            return (
              <button
                key={idx}
                disabled={disabled || isBlocked}
                onClick={() => onChange(idx)}
                aria-label={`Row ${Math.floor(idx / gridSize) + 1} Column ${(idx % gridSize) + 1}`}
                className={`aspect-square rounded-xl border-2 flex items-center justify-center relative transition-all ${
                  disabled && isTarget
                    ? 'border-emerald-500 bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                    : disabled && isSelected && !isTarget
                      ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                      : isSelected
                        ? 'border-[#6D3DF5] bg-[#6D3DF5] text-white shadow-sm'
                        : onPath
                          ? 'border-[#6D3DF5]/50 bg-[#6D3DF5]/12 text-[#6D3DF5] dark:text-violet-300'
                          : isBlocked
                            ? 'border-transparent bg-[var(--kq-border)]/45 cursor-not-allowed'
                            : isStart
                              ? 'border-[#6D3DF5]/60 bg-[#111318] text-violet-300'
                              : 'border-[var(--kq-border)] bg-[var(--kq-surface)] hover:border-[#6D3DF5]/60'
                }`}
              >
                {isStart ? (
                  <svg
                    viewBox="0 0 24 24"
                    className="w-6 h-6"
                    style={{ transform: `rotate(${DIR_ROTATION[startDir]}deg)` }}
                  >
                    <path
                      d="M12 3 L19 19 L12 15.5 L5 19 Z"
                      fill="#8B5CF6"
                      stroke="#FFFFFF"
                      strokeWidth="1.2"
                    />
                  </svg>
                ) : isBlocked ? (
                  <span className="text-xs opacity-50">🪨</span>
                ) : disabled && isTarget ? (
                  <Flag className="w-5 h-5" />
                ) : isSelected ? (
                  <Flag className="w-5 h-5" />
                ) : onPath ? (
                  <span className="text-xs font-bold tabular-nums">{stepPos}</span>
                ) : (
                  <span className="text-[11px] font-semibold text-[var(--kq-muted)] opacity-75 tabular-nums">
                    {Math.floor(idx / gridSize) + 1},{(idx % gridSize) + 1}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <p className="text-[11px] font-semibold text-[var(--kq-muted)] flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-[#6D3DF5] dark:text-violet-300" />
          <span>Yellow arrow shows the rover&apos;s starting tile &amp; facing direction.</span>
        </p>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Interactive Semantic Group Discovery Board (4-of-8 Connections style)   */
/* -------------------------------------------------------------------------- */
export const GroupSortBoard: React.FC<{
  groupTitle: string;
  tiles: string[];
  correctIndices: number[];
  pickCount: number;
  selectedIndices: number[];
  disabled: boolean;
  onChange: (nextIndices: number[]) => void;
}> = ({ groupTitle, tiles, correctIndices, pickCount, selectedIndices, disabled, onChange }) => {
  const toggleTile = (idx: number) => {
    if (disabled) return;
    if (selectedIndices.includes(idx)) {
      onChange(selectedIndices.filter((i) => i !== idx));
    } else if (selectedIndices.length < pickCount) {
      onChange([...selectedIndices, idx]);
    }
  };

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between text-xs font-bold text-[var(--kq-muted)] max-w-lg mx-auto px-1">
        <span className="tabular-nums">
          Selected {selectedIndices.length} / {pickCount} tiles
        </span>
        {!disabled && selectedIndices.length > 0 && (
          <button
            onClick={() => onChange([])}
            className="hover:text-[#6D3DF5] flex items-center gap-1"
          >
            <RotateCcw className="w-3 h-3" /> Clear
          </button>
        )}
      </div>

      {disabled && (
        <div className="max-w-lg mx-auto px-3.5 py-2 rounded-2xl bg-emerald-500/12 border border-emerald-500/35 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-center gap-1.5">
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>Hidden Link: {groupTitle}</span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-w-lg mx-auto">
        {tiles.map((word, idx) => {
          const selected = selectedIndices.includes(idx);
          const isMember = correctIndices.includes(idx);
          const showCorrect = disabled && isMember;
          const showWrong = disabled && selected && !isMember;

          return (
            <button
              key={`${word}_${idx}`}
              disabled={disabled || (!selected && selectedIndices.length >= pickCount)}
              onClick={() => toggleTile(idx)}
              className={`min-h-[54px] px-2.5 py-2 rounded-2xl border-2 text-xs sm:text-sm font-bold text-center transition-all ${
                showCorrect
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : showWrong
                    ? 'border-rose-500 bg-rose-500/15 text-rose-500'
                    : selected
                      ? 'border-violet-400 bg-[#6D3DF5] text-white shadow-sm -translate-y-0.5'
                      : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:border-[#6D3DF5]/60 disabled:opacity-45'
              }`}
            >
              {word}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Interactive Rule Switch Board (WCST Cognitive Flexibility)              */
/* -------------------------------------------------------------------------- */
const RuleStimulusShape: React.FC<{
  shape: 'circle' | 'square' | 'triangle' | 'diamond';
  colorHex: string;
  count: number;
}> = ({ shape, colorHex, count }) => {
  const positions =
    count === 1
      ? [[48, 48]]
      : count === 2
        ? [
            [30, 48],
            [66, 48],
          ]
        : count === 3
          ? [
              [48, 28],
              [28, 66],
              [68, 66],
            ]
          : [
              [30, 30],
              [66, 30],
              [30, 66],
              [66, 66],
            ];
  const r = count === 1 ? 24 : count === 2 ? 15 : 13;

  return (
    <svg width="96" height="96" viewBox="0 0 96 96" className="mx-auto drop-shadow-sm">
      {positions.map(([cx, cy], idx) => {
        if (shape === 'circle') {
          return <circle key={idx} cx={cx} cy={cy} r={r} fill={colorHex} stroke="#0F172A" strokeOpacity="0.18" strokeWidth="2.5" />;
        }
        if (shape === 'square') {
          return (
            <rect
              key={idx}
              x={cx - r}
              y={cy - r}
              width={r * 2}
              height={r * 2}
              rx={5}
              fill={colorHex}
              stroke="#0F172A"
              strokeOpacity="0.18"
              strokeWidth="2.5"
            />
          );
        }
        if (shape === 'triangle') {
          const pts = `${cx},${cy - r} ${cx + r},${cy + r} ${cx - r},${cy + r}`;
          return <polygon key={idx} points={pts} fill={colorHex} stroke="#0F172A" strokeOpacity="0.18" strokeWidth="2.5" />;
        }
        const pts = `${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`;
        return <polygon key={idx} points={pts} fill={colorHex} stroke="#0F172A" strokeOpacity="0.18" strokeWidth="2.5" />;
      })}
    </svg>
  );
};

export const RuleSwitchBoard: React.FC<{
  activeRuleLabel: string;
  ruleShifted: boolean;
  previousRuleLabel?: string;
  stimulus: {
    shape: 'circle' | 'square' | 'triangle' | 'diamond';
    colorName: string;
    colorHex: string;
    count: number;
  };
  bins: { label: string; sublabel?: string; accentHex?: string }[];
  correctBinIndex: number;
  selectedBinIndex: number | null;
  disabled: boolean;
  onSelect: (idx: number) => void;
}> = ({
  activeRuleLabel,
  ruleShifted,
  previousRuleLabel,
  stimulus,
  bins,
  correctBinIndex,
  selectedBinIndex,
  disabled,
  onSelect,
}) => {
  return (
    <div className="space-y-4 max-w-lg mx-auto">
      <div className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)]">
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
          {ruleShifted && previousRuleLabel && (
            <span className="text-[var(--kq-muted)] line-through opacity-75">{previousRuleLabel}</span>
          )}
          <span className="inline-flex items-center gap-1.5 text-[#6D3DF5] dark:text-violet-300 tracking-wide uppercase">
            <Shuffle className="w-3.5 h-3.5" />
            {ruleShifted ? 'Rule Shift · ' : ''}
            {activeRuleLabel}
          </span>
        </div>

        <div className="w-36 h-32 rounded-2xl bg-[var(--kq-surface)] border-2 border-[var(--kq-border)] shadow-sm flex flex-col items-center justify-center p-2">
          <RuleStimulusShape
            shape={stimulus.shape}
            colorHex={stimulus.colorHex}
            count={stimulus.count}
          />
        </div>

        <p className="text-[11px] font-semibold text-[var(--kq-muted)]">
          Tap the matching bin below
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {bins.map((bin, idx) => {
          const selected = selectedBinIndex === idx;
          const isCorrect = disabled && idx === correctBinIndex;
          const isWrongSelected = disabled && selected && idx !== correctBinIndex;
          return (
            <button
              key={`${bin.label}_${idx}`}
              disabled={disabled}
              onClick={() => onSelect(idx)}
              className={`min-h-[58px] px-3.5 py-2.5 rounded-2xl border-2 text-left transition-all flex items-center gap-2.5 ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-500/12 text-[var(--kq-text)]'
                  : isWrongSelected
                    ? 'border-amber-500 bg-amber-500/12 text-[var(--kq-text)]'
                    : selected
                      ? 'border-[#6D3DF5] bg-[#6D3DF5]/12 text-[var(--kq-text)] shadow-sm -translate-y-0.5'
                      : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:border-[#6D3DF5]/60'
              }`}
            >
              {bin.accentHex ? (
                <span
                  className="w-5 h-5 rounded-full shrink-0 border border-black/15"
                  style={{ backgroundColor: bin.accentHex }}
                />
              ) : (
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center text-[11px] font-bold shrink-0 ${
                    selected ? 'bg-[#6D3DF5] text-white' : 'bg-[var(--kq-surface-tint)] text-[var(--kq-muted)]'
                  }`}
                >
                  {String.fromCharCode(65 + idx)}
                </span>
              )}
              <div className="min-w-0">
                <p className="text-sm font-bold leading-tight truncate">{bin.label}</p>
                {bin.sublabel && (
                  <p className="text-[11px] font-medium text-[var(--kq-muted)] truncate">{bin.sublabel}</p>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. Interactive Stroop & Speed Duel Board                                   */
/* -------------------------------------------------------------------------- */
export const StroopSprintBoard: React.FC<{
  variant: 'color_conflict' | 'number_duel' | 'symbol_match';
  instruction: string;
  promptWord?: string;
  inkColorHex?: string;
  duelLeft?: string;
  duelRight?: string;
  choices: { label: string; swatchHex?: string; symbolCue?: string }[];
  correctChoiceIndex: number;
  selectedChoiceIndex: number | null;
  disabled: boolean;
  onSelect: (idx: number) => void;
}> = ({
  variant,
  instruction,
  promptWord,
  inkColorHex,
  choices,
  correctChoiceIndex,
  selectedChoiceIndex,
  disabled,
  onSelect,
}) => {
  if (variant === 'color_conflict') {
    return (
      <div className="space-y-4 max-w-lg mx-auto">
        <div className="p-5 rounded-2xl bg-[var(--kq-surface-tint)] border border-[var(--kq-border)] flex flex-col items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--kq-muted)]">
            <Zap className="w-3.5 h-3.5 text-amber-500" />
            {instruction}
          </span>
          <div className="px-6 py-3.5 rounded-2xl bg-[var(--kq-surface)] border border-[var(--kq-border)] shadow-sm">
            <span
              className="text-3xl sm:text-4xl font-display font-black tracking-wider select-none"
              style={{ color: inkColorHex ?? '#2563EB' }}
            >
              {promptWord}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {choices.map((c, idx) => {
            const selected = selectedChoiceIndex === idx;
            const isCorrect = disabled && idx === correctChoiceIndex;
            const isWrongSelected = disabled && selected && idx !== correctChoiceIndex;
            return (
              <button
                key={`${c.label}_${idx}`}
                disabled={disabled}
                onClick={() => onSelect(idx)}
                className={`min-h-[54px] px-3.5 py-2.5 rounded-2xl border-2 font-bold text-sm transition-all flex items-center gap-2.5 ${
                  isCorrect
                    ? 'border-emerald-500 bg-emerald-500/12 text-[var(--kq-text)]'
                    : isWrongSelected
                      ? 'border-amber-500 bg-amber-500/12 text-[var(--kq-text)]'
                      : selected
                        ? 'border-[#6D3DF5] bg-[#6D3DF5]/12 text-[var(--kq-text)] shadow-sm -translate-y-0.5'
                        : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:border-[#6D3DF5]/60'
                }`}
              >
                {c.swatchHex && (
                  <span
                    className="w-5 h-5 rounded-full shrink-0 border border-black/15 flex items-center justify-center text-[11px] text-white font-bold"
                    style={{ backgroundColor: c.swatchHex }}
                    aria-hidden="true"
                  >
                    {c.symbolCue ?? ''}
                  </span>
                )}
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Rapid Number Comparison Duel
  return (
    <div className="space-y-3.5 max-w-lg mx-auto">
      <div className="text-center">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--kq-muted)]">
          <Zap className="w-3.5 h-3.5 text-amber-500" />
          {instruction}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {choices.map((c, idx) => {
          const selected = selectedChoiceIndex === idx;
          const isCorrect = disabled && idx === correctChoiceIndex;
          const isWrongSelected = disabled && selected && idx !== correctChoiceIndex;
          return (
            <button
              key={`${c.label}_${idx}`}
              disabled={disabled}
              onClick={() => onSelect(idx)}
              className={`min-h-[112px] p-4 rounded-2xl border-2 transition-all flex flex-col items-center justify-center gap-1.5 ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-500/12 text-[var(--kq-text)]'
                  : isWrongSelected
                    ? 'border-amber-500 bg-amber-500/12 text-[var(--kq-text)]'
                    : selected
                      ? 'border-[#6D3DF5] bg-[#6D3DF5]/12 text-[var(--kq-text)] shadow-sm -translate-y-0.5'
                      : 'border-[var(--kq-border)] bg-[var(--kq-surface)] text-[var(--kq-text)] hover:border-[#6D3DF5]/60'
              }`}
            >
              <span className="text-[11px] font-bold text-[var(--kq-muted)]">
                {c.symbolCue ?? (idx === 0 ? 'Left' : 'Right')}
              </span>
              <span className="text-2xl sm:text-3xl font-display font-black tabular-nums">
                {c.label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. Interactive Sentence / Reverse Memory / Decision Chain Builder          */
/* -------------------------------------------------------------------------- */
export const SentenceBuildBoard: React.FC<{
  modeLabel: string;
  tokens: string[];
  expectedTokens: string[];
  selectedTokens: string[];
  isReverseRecall?: boolean;
  disabled: boolean;
  onChange: (next: string[]) => void;
}> = ({
  modeLabel,
  tokens,
  expectedTokens,
  selectedTokens,
  isReverseRecall,
  disabled,
  onChange,
}) => {
  // Track remaining tokens safely even if duplicate tokens ever occur
  const remaining: { token: string; poolIdx: number }[] = [];
  const usedCounts: Record<string, number> = {};
  for (const t of selectedTokens) {
    usedCounts[t] = (usedCounts[t] ?? 0) + 1;
  }
  const seenCounts: Record<string, number> = {};
  tokens.forEach((tok, idx) => {
    seenCounts[tok] = (seenCounts[tok] ?? 0) + 1;
    if (seenCounts[tok] > (usedCounts[tok] ?? 0)) {
      remaining.push({ token: tok, poolIdx: idx });
    }
  });

  return (
    <div className="space-y-3.5 max-w-lg mx-auto">
      <div className="flex items-center justify-between text-xs font-bold text-[var(--kq-muted)] px-1">
        <span>{modeLabel}</span>
        <span className="tabular-nums">
          {selectedTokens.length} / {expectedTokens.length} placed
        </span>
      </div>

      {/* Assembly rail with 1-tap remove/undo per placed token */}
      <div className="min-h-[66px] p-3 rounded-2xl bg-[var(--kq-surface-tint)] border-2 border-dashed border-[var(--kq-border)] flex flex-wrap items-center justify-center gap-2">
        {selectedTokens.length === 0 ? (
          <span className="text-xs sm:text-sm text-[var(--kq-muted)]">
            {isReverseRecall
              ? 'Tap the last item first to build the reverse chain...'
              : 'Tap tiles below in order — tap any placed tile to remove it.'}
          </span>
        ) : (
          selectedTokens.map((tok, idx) => {
            const isSlotRight = disabled && expectedTokens[idx] === tok;
            const isSlotWrong = disabled && expectedTokens[idx] !== tok;
            return (
              <button
                key={`${tok}_${idx}`}
                disabled={disabled}
                onClick={() => onChange(selectedTokens.filter((_, i) => i !== idx))}
                title="Tap to remove"
                className={`px-3 py-1.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-1.5 transition-all ${
                  isSlotRight
                    ? 'bg-emerald-500 text-white'
                    : isSlotWrong
                      ? 'bg-amber-500 text-white'
                      : 'bg-[#6D3DF5] hover:bg-[#5E2FE0] text-white border-b-[3px] border-[#5223C9] active:translate-y-[1px] active:border-b shadow-sm'
                }`}
              >
                <span className="text-[11px] opacity-80 tabular-nums">{idx + 1}.</span>
                <span>{tok}</span>
                {!disabled && <X className="w-3 h-3 opacity-80" />}
              </button>
            );
          })
        )}
      </div>

      {/* Clickable tile tray */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        {remaining.map(({ token, poolIdx }) => (
          <button
            key={`${token}_${poolIdx}`}
            disabled={disabled}
            onClick={() => onChange([...selectedTokens, token])}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[var(--kq-surface)] border-2 border-[var(--kq-border)] hover:border-[#6D3DF5] text-xs sm:text-sm font-bold text-[var(--kq-text)] transition-all active:scale-95"
          >
            {token}
          </button>
        ))}

        {!disabled && selectedTokens.length > 0 && (
          <button
            onClick={() => onChange([])}
            className="min-h-[44px] px-3 py-2 rounded-xl border border-[var(--kq-border)] text-xs font-bold text-[var(--kq-muted)] flex items-center gap-1 hover:bg-[var(--kq-surface-tint)]"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset
          </button>
        )}
      </div>
    </div>
  );
};

