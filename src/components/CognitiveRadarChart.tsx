import React, { useMemo, useState } from 'react';
import { Play } from 'lucide-react';
import { AreaProgress, COGNITIVE_AREAS, CognitiveAreaId } from '../types/knowiq';

interface RadarAxis {
  id: string;
  label: string;
  areas: CognitiveAreaId[];
}

const RADAR_AXES: RadarAxis[] = [
  { id: 'logic', label: 'Logic', areas: ['fluid', 'logic'] },
  { id: 'spatial', label: 'Spatial', areas: ['visual_spatial'] },
  { id: 'memory', label: 'Memory', areas: ['working_memory', 'short_term', 'long_term'] },
  { id: 'numbers', label: 'Numbers', areas: ['quantitative'] },
  { id: 'speed', label: 'Speed', areas: ['processing_speed'] },
  {
    id: 'verbal',
    label: 'Verbal & EQ',
    areas: ['verbal', 'crystallized', 'creativity', 'family_relations', 'social_iq'],
  },
];

function ratingToNorm(rating: number): number {
  return Math.max(0.18, Math.min(1, (rating - 700) / 500));
}

function ratingToDisplayScore(rating: number): number {
  return Math.max(60, Math.round(100 + (rating - 840) * 0.25));
}

export const CognitiveRadarChart: React.FC<{
  areaProgress: Record<CognitiveAreaId, AreaProgress>;
  onDrillArea?: (area: CognitiveAreaId, title: string) => void;
}> = ({ areaProgress, onDrillArea }) => {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  const axisData = useMemo(() => {
    return RADAR_AXES.map((axis) => {
      const currentAvg =
        axis.areas.reduce((sum, id) => sum + (areaProgress[id]?.rating ?? 840), 0) /
        axis.areas.length;
      const baselineAvg =
        axis.areas.reduce(
          (sum, id) => sum + (areaProgress[id]?.historyRatings?.[0] ?? 840),
          0
        ) / axis.areas.length;
      const weakestAreaId = [...axis.areas].sort(
        (a, b) => (areaProgress[a]?.rating ?? 840) - (areaProgress[b]?.rating ?? 840)
      )[0];
      const weakestMeta = COGNITIVE_AREAS.find((a) => a.id === weakestAreaId) ?? COGNITIVE_AREAS[0];
      const totalAttempts = axis.areas.reduce(
        (sum, id) => sum + (areaProgress[id]?.totalAttempts ?? 0),
        0
      );

      return {
        ...axis,
        currentScore: ratingToDisplayScore(currentAvg),
        baselineScore: ratingToDisplayScore(baselineAvg),
        delta: ratingToDisplayScore(currentAvg) - ratingToDisplayScore(baselineAvg),
        currentNorm: ratingToNorm(currentAvg),
        baselineNorm: ratingToNorm(baselineAvg),
        weakestAreaId,
        weakestTitle: weakestMeta.title,
        weakestShort: weakestMeta.shortTitle,
        totalAttempts,
      };
    });
  }, [areaProgress]);

  const cx = 160;
  const cy = 134;
  const maxR = 76;

  const pointFor = (idx: number, norm: number): [number, number] => {
    const angle = -Math.PI / 2 + (idx * Math.PI * 2) / RADAR_AXES.length;
    return [cx + Math.cos(angle) * maxR * norm, cy + Math.sin(angle) * maxR * norm];
  };

  const currentPoly = axisData
    .map((d, i) => pointFor(i, d.currentNorm).map((n) => n.toFixed(1)).join(','))
    .join(' ');
  const baselinePoly = axisData
    .map((d, i) => pointFor(i, d.baselineNorm).map((n) => n.toFixed(1)).join(','))
    .join(' ');

  const activeAxis = axisData[selectedIdx] ?? axisData[0];

  return (
    <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.618fr)_minmax(0,1fr)] gap-[var(--phi-space-md)] sm:gap-[var(--phi-space-lg)] items-center">
      <div className="flex justify-center">
        <svg
          viewBox="0 0 320 268"
          className="w-full max-w-[300px] h-auto select-none"
          role="img"
          aria-label="6-axis cognitive profile radar chart"
        >
          <defs>
            <linearGradient id="kq-radar-fill" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7C4DFF" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#14B8A6" stopOpacity="0.22" />
            </linearGradient>
            <linearGradient id="kq-radar-stroke" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7C4DFF" />
              <stop offset="100%" stopColor="#14B8A6" />
            </linearGradient>
          </defs>

          {/* Concentric mastery hexagons */}
          {[0.35, 0.65, 1].map((ring) => {
            const pts = RADAR_AXES.map((_, i) =>
              pointFor(i, ring).map((n) => n.toFixed(1)).join(',')
            ).join(' ');
            return (
              <polygon
                key={ring}
                points={pts}
                fill="none"
                stroke="var(--kq-border)"
                strokeOpacity="0.5"
                strokeWidth="1"
              />
            );
          })}

          {/* Spokes */}
          {RADAR_AXES.map((_, i) => {
            const [x, y] = pointFor(i, 1);
            return (
              <line
                key={i}
                x1={cx}
                y1={cy}
                x2={x}
                y2={y}
                stroke="var(--kq-border)"
                strokeOpacity="0.45"
                strokeWidth="1"
              />
            );
          })}

          {/* Baseline dashed polygon */}
          <polygon
            points={baselinePoly}
            fill="none"
            stroke="var(--kq-muted)"
            strokeOpacity="0.42"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />

          {/* Current mastery polygon */}
          <polygon
            points={currentPoly}
            fill="url(#kq-radar-fill)"
            stroke="url(#kq-radar-stroke)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Interactive vertices & axis labels */}
          {axisData.map((d, i) => {
            const [vx, vy] = pointFor(i, d.currentNorm);
            const [lx, ly] = pointFor(i, 1.24);
            const isSelected = i === selectedIdx;
            return (
              <g
                key={d.id}
                onClick={() => setSelectedIdx(i)}
                className="cursor-pointer"
              >
                {isSelected && (
                  <circle
                    cx={vx}
                    cy={vy}
                    r={11}
                    fill="#7C4DFF"
                    fillOpacity="0.18"
                  />
                )}
                <circle
                  cx={vx}
                  cy={vy}
                  r={isSelected ? 6 : 4}
                  fill={isSelected ? '#7C4DFF' : '#6D3DF5'}
                  stroke="var(--kq-surface)"
                  strokeWidth="2"
                />
                <text
                  x={lx}
                  y={ly + 3}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isSelected ? '800' : '600'}
                  fill={isSelected ? '#6D3DF5' : 'var(--kq-muted)'}
                  className={isSelected ? 'dark:fill-violet-300' : ''}
                >
                  {d.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Axis Readout & Direct Drill Action — zero nested borders */}
      <div className="space-y-3.5 min-w-0">
        <div className="flex flex-wrap gap-1.5">
          {axisData.map((d, i) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedIdx(i)}
              aria-pressed={selectedIdx === i}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                selectedIdx === i
                  ? 'bg-[#6D3DF5] text-white shadow-[0_6px_16px_-6px_rgba(109,61,245,0.6)]'
                  : 'bg-[var(--kq-surface-tint)]/60 text-[var(--kq-muted)] hover:text-[var(--kq-text)] hover:bg-[var(--kq-surface-tint)]'
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>

        <div
          className="p-4 sm:p-5 rounded-2xl bg-[var(--kq-surface-tint)]/45 space-y-3.5"
          style={{
            backgroundImage:
              'radial-gradient(ellipse at 92% 10%, rgba(109,61,245,0.11) 0%, transparent 65%)',
          }}
        >
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-lg font-display font-bold text-[var(--kq-text)] leading-tight truncate">
                {activeAxis.label}
              </h3>
              <div className="flex items-center gap-3 text-[11px] font-semibold text-[var(--kq-muted)] mt-1.5">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-gradient-to-br from-[#7C4DFF] to-[#14B8A6]" aria-hidden="true" />
                  Now
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full border border-dashed border-[var(--kq-muted)]" aria-hidden="true" />
                  Start
                </span>
              </div>
            </div>
            <div className="text-right tabular-nums shrink-0">
              <p className="text-3xl font-display font-bold text-[#6D3DF5] dark:text-violet-300 leading-none tracking-[-0.03em]">
                {activeAxis.currentScore}
              </p>
              <p
                className={`text-[11px] font-bold mt-1 ${
                  activeAxis.delta > 0
                    ? 'text-teal-600 dark:text-teal-400'
                    : activeAxis.delta < 0
                      ? 'text-rose-500 dark:text-rose-400'
                      : 'text-[var(--kq-muted)]'
                }`}
              >
                {activeAxis.delta > 0
                  ? `+${activeAxis.delta}`
                  : activeAxis.delta < 0
                    ? `${activeAxis.delta}`
                    : `${activeAxis.totalAttempts} done`}
              </p>
            </div>
          </div>

          {onDrillArea && (
            <button
              type="button"
              onClick={() => onDrillArea(activeAxis.weakestAreaId, activeAxis.weakestTitle)}
              className="w-full min-h-[42px] px-4 rounded-xl bg-gradient-to-r from-[#6D3DF5] to-[#7C4DFF] hover:brightness-105 text-white font-bold text-xs flex items-center justify-between shadow-[0_8px_18px_-8px_rgba(109,61,245,0.62)] active:scale-[0.98] transition-all cursor-pointer"
            >
              <span>Train {activeAxis.weakestShort}</span>
              <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
